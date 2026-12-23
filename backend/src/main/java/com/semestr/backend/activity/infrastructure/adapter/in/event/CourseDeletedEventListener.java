package com.semestr.backend.activity.infrastructure.adapter.in.event;

import com.semestr.backend.activity.domain.port.in.HandleCourseDeletedUseCase;
import com.semestr.backend.course.api.CourseDeletedEvent;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

@Component
class CourseDeletedEventListener {

    private final HandleCourseDeletedUseCase handleCourseDeletedUseCase;

    CourseDeletedEventListener(HandleCourseDeletedUseCase handleCourseDeletedUseCase) {
        this.handleCourseDeletedUseCase = handleCourseDeletedUseCase;
    }

    @ApplicationModuleListener
    void onCourseDeleted(CourseDeletedEvent event) {
        handleCourseDeletedUseCase.handleCourseDeleted(
                event.userId(),
                event.courseId(),
                event.activityAction(),
                event.deletedAt()
        );
    }
}
