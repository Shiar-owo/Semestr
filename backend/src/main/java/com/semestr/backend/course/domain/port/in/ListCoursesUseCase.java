package com.semestr.backend.course.domain.port.in;

import com.semestr.backend.course.domain.model.Course;
import java.util.List;
import java.util.UUID;

public interface ListCoursesUseCase {

    List<Course> listCourses(UUID userId, Boolean archived);
}
