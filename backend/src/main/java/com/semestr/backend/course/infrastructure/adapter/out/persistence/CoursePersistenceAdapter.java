package com.semestr.backend.course.infrastructure.adapter.out.persistence;

import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.port.out.CourseRepository;
import com.semestr.backend.shared.domain.ConflictException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Repository;

@Repository
class CoursePersistenceAdapter implements CourseRepository {

    private final SpringDataCourseRepository jpaRepository;

    CoursePersistenceAdapter(SpringDataCourseRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<Course> findAllActiveByUserId(UUID userId) {
        return jpaRepository.findAllActiveByUserId(userId).stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public List<Course> findAllActiveByUserIdAndArchived(UUID userId, boolean archived) {
        return jpaRepository.findAllActiveByUserIdAndArchived(userId, archived).stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public Optional<Course> findActiveByIdAndUserId(UUID courseId, UUID userId) {
        return jpaRepository.findByIdAndUserIdAndDeletedAtIsNull(courseId, userId)
                .map(this::toDomain);
    }

    @Override
    public boolean existsById(UUID courseId) {
        return jpaRepository.existsById(courseId);
    }

    @Override
    public Course save(Course course) {
        CourseJpaEntity entity = jpaRepository.findById(course.id())
                .orElseGet(CourseJpaEntity::new);
        copyDomainFields(course, entity);
        try {
            CourseJpaEntity saved = jpaRepository.saveAndFlush(entity);
            return toDomain(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("No se pudo guardar el curso por un conflicto de datos");
        }
    }

    private void copyDomainFields(Course domain, CourseJpaEntity entity) {
        entity.setId(domain.id());
        entity.setUserId(domain.userId());
        entity.setName(domain.name());
        entity.setCode(domain.code());
        entity.setProfessor(domain.professor());
        entity.setPeriod(domain.period());
        entity.setDescription(domain.description());
        entity.setColor(domain.color());
        entity.setArchived(domain.archived());
        entity.setCreatedAt(domain.createdAt());
        entity.setUpdatedAt(domain.updatedAt());
        entity.setDeletedAt(domain.deletedAt());
    }

    private Course toDomain(CourseJpaEntity entity) {
        return new Course(
                entity.getId(),
                entity.getUserId(),
                entity.getName(),
                entity.getCode(),
                entity.getProfessor(),
                entity.getPeriod(),
                entity.getDescription(),
                entity.getColor(),
                entity.isArchived(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt()
        );
    }
}
