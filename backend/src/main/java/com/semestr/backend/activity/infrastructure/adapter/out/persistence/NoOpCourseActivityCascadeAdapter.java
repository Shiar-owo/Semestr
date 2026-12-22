package com.semestr.backend.activity.infrastructure.adapter.out.persistence;

import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import java.time.Instant;
import java.util.UUID;

public class NoOpCourseActivityCascadeAdapter implements CourseActivityCascadePort {

    @Override
    public long countActiveByCourseId(UUID userId, UUID courseId) {
        return 0L;
    }

    @Override
    public void unlinkFromCourse(UUID userId, UUID courseId, Instant updatedAt) {
        // Real JPA persistence adapter will replace this in SMTR-30.
    }

    @Override
    public void softDeleteByCourseId(UUID userId, UUID courseId, Instant deletedAt) {
        // Real JPA persistence adapter will replace this in SMTR-30.
    }
}
