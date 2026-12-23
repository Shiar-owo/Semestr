package com.semestr.backend.activity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import com.semestr.backend.course.api.CourseOwnershipPort;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.FieldPatch;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ActivityServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T18:00:00Z");
    private static final Instant DUE = Instant.parse("2026-12-30T23:59:00Z");

    private ActivityRepository activityRepository;
    private CourseOwnershipPort courseOwnershipPort;
    private ActivityService service;

    @BeforeEach
    void setUp() {
        activityRepository = mock(ActivityRepository.class);
        courseOwnershipPort = mock(CourseOwnershipPort.class);
        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
        service = new ActivityService(activityRepository, courseOwnershipPort, clock);
    }

    @Test
    void createActivityRejectsDuplicateClientUuid() {
        UUID id = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(activityRepository.existsById(id)).thenReturn(true);

        CreateActivityCommand command = new CreateActivityCommand(
                id, userId, null, "Duplicada", null, null, DUE, null, null, null, null
        );

        assertThatThrownBy(() -> service.createActivity(command))
                .isInstanceOf(ConflictException.class);
        verify(activityRepository, never()).save(any());
    }

    @Test
    void createActivityValidatesCourseOwnership_RN02() {
        UUID userId = UUID.randomUUID();
        UUID foreignCourseId = UUID.randomUUID();
        when(courseOwnershipPort.existsActiveByIdAndUserId(foreignCourseId, userId)).thenReturn(false);

        CreateActivityCommand command = new CreateActivityCommand(
                null, userId, foreignCourseId, "Tarea", null, ActivityType.TAREA, DUE, null, false, ActivityPriority.MEDIA, null
        );

        assertThatThrownBy(() -> service.createActivity(command))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("curso");
        verify(activityRepository, never()).save(any());
    }

    @Test
    void updateActivityReturnsCurrentWithoutSavingWhenNoChanges() {
        UUID userId = UUID.randomUUID();
        Activity existing = Activity.create(
                UUID.randomUUID(), userId, null, "Original", null, ActivityType.TAREA, DUE, null, false, ActivityPriority.MEDIA, null, NOW
        );
        when(activityRepository.findActiveByIdAndUserId(existing.id(), userId)).thenReturn(Optional.of(existing));

        UpdateActivityCommand empty = new UpdateActivityCommand(
                existing.id(), userId,
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent()
        );

        Activity result = service.updateActivity(empty);

        assertThat(result).isSameAs(existing);
        verify(activityRepository, never()).save(any());
    }

    @Test
    void deleteActivitySoftDeletesOwnedActivity() {
        UUID userId = UUID.randomUUID();
        Activity existing = Activity.create(
                UUID.randomUUID(), userId, null, "Eliminar", null, ActivityType.OTRO, DUE, null, false, ActivityPriority.BAJA, null, NOW
        );
        when(activityRepository.findActiveByIdAndUserId(existing.id(), userId)).thenReturn(Optional.of(existing));

        service.deleteActivity(userId, existing.id());

        verify(activityRepository).save(any(Activity.class));
    }

    @Test
    void getActivityThrowsNotFoundWhenForeignOrMissing() {
        UUID userId = UUID.randomUUID();
        UUID activityId = UUID.randomUUID();
        when(activityRepository.findActiveByIdAndUserId(activityId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getActivity(userId, activityId))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
