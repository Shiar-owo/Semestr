package com.semestr.backend.course.domain.port.in;

import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.CreateCourseCommand;

public interface CreateCourseUseCase {

    Course createCourse(CreateCourseCommand command);
}
