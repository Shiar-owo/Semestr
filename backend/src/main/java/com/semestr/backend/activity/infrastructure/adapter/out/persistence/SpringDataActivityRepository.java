package com.semestr.backend.activity.infrastructure.adapter.out.persistence;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SpringDataActivityRepository extends
        JpaRepository<ActivityJpaEntity, UUID>,
        JpaSpecificationExecutor<ActivityJpaEntity> {

    Optional<ActivityJpaEntity> findByIdAndUserIdAndDeletedAtIsNull(UUID id, UUID userId);

    long countByUserIdAndCourseIdAndDeletedAtIsNull(UUID userId, UUID courseId);

    @Modifying
    @Query("""
            UPDATE ActivityJpaEntity a
            SET a.courseId = null, a.updatedAt = :updatedAt
            WHERE a.userId = :userId AND a.courseId = :courseId AND a.deletedAt IS NULL
            """)
    int unlinkFromCourse(
            @Param("userId") UUID userId,
            @Param("courseId") UUID courseId,
            @Param("updatedAt") Instant updatedAt
    );

    @Modifying
    @Query("""
            UPDATE ActivityJpaEntity a
            SET a.deletedAt = :deletedAt, a.updatedAt = :deletedAt
            WHERE a.userId = :userId AND a.courseId = :courseId AND a.deletedAt IS NULL
            """)
    int softDeleteByCourseId(
            @Param("userId") UUID userId,
            @Param("courseId") UUID courseId,
            @Param("deletedAt") Instant deletedAt
    );
}
