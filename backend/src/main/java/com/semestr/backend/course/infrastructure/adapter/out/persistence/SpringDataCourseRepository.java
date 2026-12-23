package com.semestr.backend.course.infrastructure.adapter.out.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SpringDataCourseRepository extends JpaRepository<CourseJpaEntity, UUID> {

    @Query("select c from CourseJpaEntity c where c.userId = :userId and c.deletedAt is null order by lower(c.name) asc, c.createdAt asc")
    List<CourseJpaEntity> findAllActiveByUserId(@Param("userId") UUID userId);

    @Query("select c from CourseJpaEntity c where c.userId = :userId and c.archived = :archived and c.deletedAt is null order by lower(c.name) asc, c.createdAt asc")
    List<CourseJpaEntity> findAllActiveByUserIdAndArchived(@Param("userId") UUID userId, @Param("archived") boolean archived);

    Optional<CourseJpaEntity> findByIdAndUserIdAndDeletedAtIsNull(UUID id, UUID userId);
}
