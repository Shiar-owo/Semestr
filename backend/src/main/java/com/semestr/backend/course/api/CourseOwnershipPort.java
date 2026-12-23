package com.semestr.backend.course.api;

import java.util.UUID;

public interface CourseOwnershipPort {

    boolean existsActiveByIdAndUserId(UUID courseId, UUID userId);
}
