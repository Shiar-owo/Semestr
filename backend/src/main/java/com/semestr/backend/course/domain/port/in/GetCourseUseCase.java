package com.semestr.backend.course.domain.port.in;

import com.semestr.backend.course.domain.model.Course;
import java.util.UUID;

public interface GetCourseUseCase {

    Course getCourse(UUID userId, UUID courseId);
}
