package com.semestr.backend.activity.application;

import com.semestr.backend.activity.domain.port.in.HandleCourseDeletedUseCase;
import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import com.semestr.backend.course.api.CourseActivityDeletionAction;
import com.semestr.backend.course.api.CourseActivityPresencePort;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class CourseActivityLifecycleService implements HandleCourseDeletedUseCase, CourseActivityPresencePort {

    private static final Logger log = LoggerFactory.getLogger(CourseActivityLifecycleService.class);

    private final CourseActivityCascadePort cascadePort;

    public CourseActivityLifecycleService(CourseActivityCascadePort cascadePort) {
        this.cascadePort = cascadePort;
    }

    @Override
    public long countActiveActivitiesByCourseId(UUID userId, UUID courseId) {
        return cascadePort.countActiveByCourseId(userId, courseId);
    }

    @Override
    public void handleCourseDeleted(
            UUID userId,
            UUID courseId,
            CourseActivityDeletionAction action,
            Instant deletedAt
    ) {
        if (action == CourseActivityDeletionAction.DELETE) {
            cascadePort.softDeleteByCourseId(userId, courseId, deletedAt);
            log.info("activity_course_deleted_soft_deleted userId={} courseId={}", userId, courseId);
            return;
        }
        cascadePort.unlinkFromCourse(userId, courseId, deletedAt);
        log.info("activity_course_deleted_unlinked userId={} courseId={}", userId, courseId);
    }
}
