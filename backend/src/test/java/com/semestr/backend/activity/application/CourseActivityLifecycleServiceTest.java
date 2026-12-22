package com.semestr.backend.activity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import com.semestr.backend.course.api.CourseActivityDeletionAction;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CourseActivityLifecycleServiceTest {

    private CourseActivityCascadePort cascadePort;
    private CourseActivityLifecycleService service;

    @BeforeEach
    void setUp() {
        cascadePort = mock(CourseActivityCascadePort.class);
        service = new CourseActivityLifecycleService(cascadePort);
    }

    @Test
    void countsActiveActivitiesByCourseId() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        when(cascadePort.countActiveByCourseId(userId, courseId)).thenReturn(3L);

        assertThat(service.countActiveActivitiesByCourseId(userId, courseId)).isEqualTo(3L);
    }

    @Test
    void unlinksActivitiesOnUnlinkAction() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-22T18:00:00Z");

        service.handleCourseDeleted(userId, courseId, CourseActivityDeletionAction.UNLINK, now);

        verify(cascadePort).unlinkFromCourse(userId, courseId, now);
        verifyNoMoreInteractions(cascadePort);
    }

    @Test
    void softDeletesActivitiesOnDeleteAction() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-22T18:00:00Z");

        service.handleCourseDeleted(userId, courseId, CourseActivityDeletionAction.DELETE, now);

        verify(cascadePort).softDeleteByCourseId(userId, courseId, now);
        verifyNoMoreInteractions(cascadePort);
    }
}
