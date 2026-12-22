package com.semestr.backend.course.domain.port.in;

import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.UpdateCourseCommand;

public interface UpdateCourseUseCase {

    Course updateCourse(UpdateCourseCommand command);
}
