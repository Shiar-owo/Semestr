package com.semestr.backend.course.domain.port.in;

import java.util.UUID;

public interface DeleteCourseUseCase {

    void deleteCourse(UUID userId, UUID courseId);
}
