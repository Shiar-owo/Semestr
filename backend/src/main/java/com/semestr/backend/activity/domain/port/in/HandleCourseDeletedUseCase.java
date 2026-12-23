package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.course.api.CourseActivityDeletionAction;
import java.time.Instant;
import java.util.UUID;

public interface HandleCourseDeletedUseCase {

    void handleCourseDeleted(UUID userId, UUID courseId, CourseActivityDeletionAction action, Instant deletedAt);
}
