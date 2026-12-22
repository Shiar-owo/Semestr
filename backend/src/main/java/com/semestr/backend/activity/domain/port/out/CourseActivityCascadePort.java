package com.semestr.backend.activity.domain.port.out;

import java.time.Instant;
import java.util.UUID;

public interface CourseActivityCascadePort {

    long countActiveByCourseId(UUID userId, UUID courseId);

    void unlinkFromCourse(UUID userId, UUID courseId, Instant updatedAt);

    void softDeleteByCourseId(UUID userId, UUID courseId, Instant deletedAt);
}
