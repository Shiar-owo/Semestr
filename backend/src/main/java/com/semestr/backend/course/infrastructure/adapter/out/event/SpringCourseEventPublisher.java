package com.semestr.backend.course.infrastructure.adapter.out.event;

import com.semestr.backend.course.api.CourseDeletedEvent;
import com.semestr.backend.course.domain.port.out.CourseEventPublisher;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

@Component
class SpringCourseEventPublisher implements CourseEventPublisher {

    private final ApplicationEventPublisher eventPublisher;

    SpringCourseEventPublisher(ApplicationEventPublisher eventPublisher) {
        this.eventPublisher = eventPublisher;
    }

    @Override
    public void publishCourseDeleted(CourseDeletedEvent event) {
        eventPublisher.publishEvent(event);
    }
}
