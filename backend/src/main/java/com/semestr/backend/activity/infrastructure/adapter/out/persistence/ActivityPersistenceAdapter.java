package com.semestr.backend.activity.infrastructure.adapter.out.persistence;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import com.semestr.backend.shared.domain.ConflictException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class ActivityPersistenceAdapter implements ActivityRepository, CourseActivityCascadePort {

    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.asc("dueDate"),
            Sort.Order.asc("createdAt")
    );
    private static final Sort COMPLETED_SORT = Sort.by(
            Sort.Order.desc("completedAt"),
            Sort.Order.desc("updatedAt")
    );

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
    public ActivityPage findAllActiveByUserId(UUID userId, ActivityStatus status, int page, int size) {
        Page<ActivityJpaEntity> result;
        if (status == null) {
            result = jpaRepository.findAllByUserIdAndDeletedAtIsNull(
                    userId,
                    PageRequest.of(page, size, DEFAULT_SORT)
            );
        } else {
            Sort sort = status == ActivityStatus.COMPLETADA ? COMPLETED_SORT : DEFAULT_SORT;
            result = jpaRepository.findAllByUserIdAndStatusAndDeletedAtIsNull(
                    userId,
                    status.name(),
                    PageRequest.of(page, size, sort)
            );
        }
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
