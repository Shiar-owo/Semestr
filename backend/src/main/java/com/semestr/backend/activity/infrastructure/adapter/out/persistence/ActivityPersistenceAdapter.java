package com.semestr.backend.activity.infrastructure.adapter.out.persistence;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivitySearchCriteria;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import com.semestr.backend.shared.domain.ConflictException;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class ActivityPersistenceAdapter implements ActivityRepository, CourseActivityCascadePort {

    private final SpringDataActivityRepository jpaRepository;

    ActivityPersistenceAdapter(SpringDataActivityRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public Activity save(Activity activity) {
        ActivityJpaEntity entity = jpaRepository.findById(activity.id())
                .orElseGet(ActivityJpaEntity::new);
        copyDomainFields(activity, entity);
        try {
            ActivityJpaEntity saved = jpaRepository.saveAndFlush(entity);
            return toDomain(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("No se pudo guardar la actividad por un conflicto de datos");
        }
    }

    @Override
    public boolean existsById(UUID activityId) {
        return jpaRepository.existsById(activityId);
    }

    @Override
    public Optional<Activity> findActiveByIdAndUserId(UUID activityId, UUID userId) {
        return jpaRepository.findByIdAndUserIdAndDeletedAtIsNull(activityId, userId)
                .map(this::toDomain);
    }

    @Override
    public ActivityPage findAllActiveByCriteria(UUID userId, ActivitySearchCriteria criteria) {
        Specification<ActivityJpaEntity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("userId"), userId));
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (criteria.status() != null) {
                predicates.add(cb.equal(root.get("status"), criteria.status().name()));
            }
            if (criteria.courseId() != null) {
                predicates.add(cb.equal(root.get("courseId"), criteria.courseId()));
            }
            if (criteria.type() != null) {
                predicates.add(cb.equal(root.get("type"), criteria.type().name()));
            }
            if (criteria.priority() != null) {
                predicates.add(cb.equal(root.get("priority"), criteria.priority().name()));
            }
            if (criteria.excludedCourseIds() != null && !criteria.excludedCourseIds().isEmpty()) {
                predicates.add(cb.or(
                        cb.isNull(root.get("courseId")),
                        cb.not(root.get("courseId").in(criteria.excludedCourseIds()))
                ));
            }
            if (criteria.from() != null) {
                Expression<Instant> effectiveEnd = cb.coalesce(root.get("endDate"), root.get("dueDate"));
                predicates.add(cb.greaterThanOrEqualTo(effectiveEnd, criteria.from()));
            }
            if (criteria.to() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("dueDate"), criteria.to()));
            }
            if (criteria.queryText() != null) {
                String escaped = escapeLike(criteria.queryText().toLowerCase(Locale.ROOT));
                String pattern = "%" + escaped + "%";
                Predicate titleMatch = cb.like(cb.lower(root.get("title")), pattern, '\\');
                Predicate descMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("description"), "")),
                        pattern,
                        '\\'
                );
                predicates.add(cb.or(titleMatch, descMatch));
            }
            if (criteria.overdue() != null) {
                Expression<Instant> effectiveDeadline = cb.coalesce(root.get("endDate"), root.get("dueDate"));
                Predicate timedOverdue = cb.and(
                        cb.isFalse(root.get("allDay")),
                        cb.lessThan(effectiveDeadline, criteria.now())
                );
                Predicate allDayOverdue = cb.and(
                        cb.isTrue(root.get("allDay")),
                        cb.lessThan(effectiveDeadline, criteria.startOfTodayUtc())
                );
                Predicate isOverduePredicate = cb.and(
                        cb.equal(root.get("status"), ActivityStatus.PENDIENTE.name()),
                        cb.or(timedOverdue, allDayOverdue)
                );
                predicates.add(criteria.overdue() ? isOverduePredicate : cb.not(isOverduePredicate));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Sort.Direction direction = criteria.sortAscending() ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort.Order tieBreaker = "completedAt".equals(criteria.sortField())
                ? Sort.Order.desc("updatedAt")
                : Sort.Order.asc("createdAt");
        Sort sort = Sort.by(new Sort.Order(direction, criteria.sortField()), tieBreaker);

        Page<ActivityJpaEntity> result = jpaRepository.findAll(
                spec,
                PageRequest.of(criteria.page(), criteria.size(), sort)
        );
        return new ActivityPage(
                result.getContent().stream().map(this::toDomain).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public long countActiveByCourseId(UUID userId, UUID courseId) {
        return jpaRepository.countByUserIdAndCourseIdAndDeletedAtIsNull(userId, courseId);
    }

    @Override
    @Transactional
    public void unlinkFromCourse(UUID userId, UUID courseId, Instant updatedAt) {
        jpaRepository.unlinkFromCourse(userId, courseId, updatedAt);
    }

    @Override
    @Transactional
    public void softDeleteByCourseId(UUID userId, UUID courseId, Instant deletedAt) {
        jpaRepository.softDeleteByCourseId(userId, courseId, deletedAt);
    }

    private static String escapeLike(String raw) {
        return raw.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    private void copyDomainFields(Activity domain, ActivityJpaEntity entity) {
        entity.setId(domain.id());
        entity.setUserId(domain.userId());
        entity.setCourseId(domain.courseId());
        entity.setTitle(domain.title());
        entity.setDescription(domain.description());
        entity.setType(domain.type().name());
        entity.setDueDate(domain.dueDate());
        entity.setEndDate(domain.endDate());
        entity.setAllDay(domain.allDay());
        entity.setPriority(domain.priority().name());
        entity.setStatus(domain.status().name());
        entity.setCompletedAt(domain.completedAt());
        entity.setRemindBeforeMinutes(domain.remindBeforeMinutes());
        entity.setCreatedAt(domain.createdAt());
        entity.setUpdatedAt(domain.updatedAt());
        entity.setDeletedAt(domain.deletedAt());
    }

    private Activity toDomain(ActivityJpaEntity entity) {
        return new Activity(
                entity.getId(),
                entity.getUserId(),
                entity.getCourseId(),
                entity.getTitle(),
                entity.getDescription(),
                ActivityType.valueOf(entity.getType()),
                entity.getDueDate(),
                entity.getEndDate(),
                entity.isAllDay(),
                ActivityPriority.valueOf(entity.getPriority()),
                ActivityStatus.valueOf(entity.getStatus()),
                entity.getCompletedAt(),
                entity.getRemindBeforeMinutes(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt()
        );
    }
}
