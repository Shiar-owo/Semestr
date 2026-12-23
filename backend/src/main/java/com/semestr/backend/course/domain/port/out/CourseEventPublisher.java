package com.semestr.backend.course.domain.port.out;

import com.semestr.backend.course.api.CourseDeletedEvent;

public interface CourseEventPublisher {

    void publishCourseDeleted(CourseDeletedEvent event);
}
