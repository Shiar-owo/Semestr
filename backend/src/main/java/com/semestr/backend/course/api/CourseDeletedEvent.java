package com.semestr.backend.course.api;

import java.time.Instant;
import java.util.UUID;

public record CourseDeletedEvent(
        UUID courseId,
        UUID userId,
        CourseActivityDeletionAction activityAction,
        Instant deletedAt
) {
}
