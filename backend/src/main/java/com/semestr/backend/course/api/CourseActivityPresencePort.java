package com.semestr.backend.course.api;

import java.util.UUID;

public interface CourseActivityPresencePort {

    long countActiveActivitiesByCourseId(UUID userId, UUID courseId);
}
