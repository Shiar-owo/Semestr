package com.semestr.backend.activity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityFilterQuery;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivitySearchCriteria;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.model.ActivityView;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;
import com.semestr.backend.activity.domain.model.TodayActivitiesView;
import com.semestr.backend.activity.domain.model.TodayQueryWindow;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import com.semestr.backend.course.api.CourseOwnershipPort;
import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.FieldPatch;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.api.UserAccountPort;
import com.semestr.backend.user.api.UserCredentialsView;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class ActivityServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T18:00:00Z");
    private static final Instant DUE = Instant.parse("2026-12-30T23:59:00Z");

    private ActivityRepository activityRepository;
    private CourseOwnershipPort courseOwnershipPort;
    private UserAccountPort userAccountPort;
    private ActivityService service;

    @BeforeEach
    void setUp() {
        activityRepository = mock(ActivityRepository.class);
        courseOwnershipPort = mock(CourseOwnershipPort.class);
        userAccountPort = mock(UserAccountPort.class);
        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
        service = new ActivityService(activityRepository, courseOwnershipPort, userAccountPort, clock);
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

        ActivityView result = service.updateActivity(empty);

        assertThat(result.activity()).isSameAs(existing);
        assertThat(result.overdue()).isFalse();
        verify(activityRepository, never()).save(any());
    }

    @Test
    void getActivityComputesOverdueUsingUserProfileTimezone() {
        // NOW = 2026-12-23T18:00:00Z -> 2026-12-23 13:00 Lima.
        // Actividad allDay del 2026-12-22 23:00 Lima (2026-12-23T04:00:00Z).
        UUID userId = UUID.randomUUID();
        Activity allDay = Activity.create(
                UUID.randomUUID(), userId, null, "Entrega ayer Lima", null, ActivityType.TAREA,
                Instant.parse("2026-12-23T04:00:00Z"), null, true, ActivityPriority.MEDIA, null, NOW
        );
        when(activityRepository.findActiveByIdAndUserId(allDay.id(), userId)).thenReturn(Optional.of(allDay));

        // En America/Lima es del 22 dic -> vencida el 23 dic
        when(userAccountPort.findActiveById(userId)).thenReturn(Optional.of(
                new UserCredentialsView(userId, "Lucía", "l@u.edu", "hash", "America/Lima", "WEEKDAY_LONG", null, null)
        ));
        assertThat(service.getActivity(userId, allDay.id()).overdue()).isTrue();

        // En UTC ya era 23 dic -> todavía dentro del día 23 dic
        when(userAccountPort.findActiveById(userId)).thenReturn(Optional.of(
                new UserCredentialsView(userId, "Lucía", "l@u.edu", "hash", "UTC", "WEEKDAY_LONG", null, null)
        ));
        assertThat(service.getActivity(userId, allDay.id()).overdue()).isFalse();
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

    @Test
    void completeAndReopenActivityHandleIdempotencyAndOverdue() {
        UUID userId = UUID.randomUUID();
        Instant pastDue = NOW.minusSeconds(3600);
        Activity pending = Activity.create(
                UUID.randomUUID(), userId, null, "Pendiente vencida", null, ActivityType.TAREA,
                pastDue, null, false, ActivityPriority.ALTA, null, pastDue.minusSeconds(600)
        );
        when(activityRepository.findActiveByIdAndUserId(pending.id(), userId)).thenReturn(Optional.of(pending));
        when(activityRepository.save(any(Activity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userAccountPort.findActiveById(userId)).thenReturn(Optional.of(
                new UserCredentialsView(userId, "Lucía", "l@u.edu", "hash", "America/Lima", "WEEKDAY_LONG", null, null)
        ));

        ActivityView completedView = service.completeActivity(userId, pending.id());
        assertThat(completedView.activity().completedAt()).isEqualTo(NOW);
        assertThat(completedView.overdue()).isFalse();

        when(activityRepository.findActiveByIdAndUserId(pending.id(), userId))
                .thenReturn(Optional.of(completedView.activity()));
        ActivityView reopenedView = service.reopenActivity(userId, pending.id());
        assertThat(reopenedView.activity().completedAt()).isNull();
        assertThat(reopenedView.activity().dueDate()).isEqualTo(pastDue);
        assertThat(reopenedView.overdue()).isTrue();
    }

    @Test
    void listActivitiesValidatesDateRangeAndSortAndExcludesArchivedCoursesWhenRequested() {
        UUID userId = UUID.randomUUID();
        UUID archivedCourseId = UUID.randomUUID();

        ActivityFilterQuery invalidRange = new ActivityFilterQuery(
                null, null, null, null, null,
                NOW.plusSeconds(3600), NOW, null, null, 0, 20, null
        );
        assertThatThrownBy(() -> service.listActivities(userId, invalidRange))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("to");

        ActivityFilterQuery invalidSort = new ActivityFilterQuery(
                null, null, null, null, null,
                null, null, null, null, 0, 20, "sqlInjection,asc"
        );
        assertThatThrownBy(() -> service.listActivities(userId, invalidSort))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("ordenamiento");

        when(courseOwnershipPort.findArchivedCourseIdsByUserId(userId)).thenReturn(Set.of(archivedCourseId));
        when(activityRepository.findAllActiveByCriteria(any(UUID.class), any(ActivitySearchCriteria.class)))
                .thenReturn(new ActivityPage(List.of(), 0, 20, 0, 0));

        ActivityFilterQuery excludeArchived = new ActivityFilterQuery(
                null, null, null, null, null,
                null, null, "  cálculo  ", false, 0, 20, "dueDate,desc"
        );
        service.listActivities(userId, excludeArchived);

        verify(courseOwnershipPort).findArchivedCourseIdsByUserId(userId);
        verify(activityRepository).findAllActiveByCriteria(any(UUID.class), any(ActivitySearchCriteria.class));
    }

    @Test
    void getTodayActivitiesComputesDayAndIsoWeekBoundariesPerUserTimezone() {
        // 2026-12-28T02:00:00Z:
        // - En America/Lima (-05:00): domingo 2026-12-27 21:00 -> semana ISO 2026-12-21..2026-12-28
        // - En UTC: lunes 2026-12-28 02:00 -> semana ISO 2026-12-28..2027-01-04
        Instant sundayNightLima = Instant.parse("2026-12-28T02:00:00Z");
        ActivityService zonedService = new ActivityService(
                activityRepository,
                courseOwnershipPort,
                userAccountPort,
                Clock.fixed(sundayNightLima, ZoneOffset.UTC)
        );
        UUID userId = UUID.randomUUID();
        UUID archivedCourseId = UUID.randomUUID();

        Activity overdueActivity = Activity.create(
                UUID.randomUUID(), userId, null, "Atrasada", null, ActivityType.TAREA,
                Instant.parse("2026-12-26T15:00:00Z"), null, false, ActivityPriority.ALTA, null,
                Instant.parse("2026-12-20T15:00:00Z")
        );
        Activity todayActivity = Activity.create(
                UUID.randomUUID(), userId, null, "Hoy Lima", null, ActivityType.EXAMEN,
                Instant.parse("2026-12-28T04:00:00Z"), null, false, ActivityPriority.MEDIA, null,
                Instant.parse("2026-12-20T15:00:00Z")
        );

        when(courseOwnershipPort.findArchivedCourseIdsByUserId(userId)).thenReturn(Set.of(archivedCourseId));
        when(activityRepository.findActiveOverdue(any(UUID.class), any(TodayQueryWindow.class)))
                .thenReturn(List.of(overdueActivity));
        when(activityRepository.findActiveDueTodayNotOverdue(any(UUID.class), any(TodayQueryWindow.class)))
                .thenReturn(List.of(todayActivity));
        when(activityRepository.countActivePending(userId, Set.of(archivedCourseId))).thenReturn(5L);
        when(activityRepository.countCompletedInRange(any(), any(), any(), any())).thenReturn(3L);

        // America/Lima
        when(userAccountPort.findActiveById(userId)).thenReturn(Optional.of(
                new UserCredentialsView(userId, "Lucía", "l@u.edu", "hash", "America/Lima", "WEEKDAY_LONG", null, null)
        ));
        TodayActivitiesView limaView = zonedService.getTodayActivities(userId, false);

        assertThat(limaView.timezone()).isEqualTo("America/Lima");
        assertThat(limaView.date()).isEqualTo(LocalDate.of(2026, 12, 27));
        assertThat(limaView.weekStart()).isEqualTo(Instant.parse("2026-12-21T05:00:00Z"));
        assertThat(limaView.weekEnd()).isEqualTo(Instant.parse("2026-12-28T05:00:00Z"));
        assertThat(limaView.summary().pendingCount()).isEqualTo(5L);
        assertThat(limaView.summary().overdueCount()).isEqualTo(1L);
        assertThat(limaView.summary().todayCount()).isEqualTo(1L);
        assertThat(limaView.summary().completedThisWeekCount()).isEqualTo(3L);
        assertThat(limaView.overdue()).hasSize(1);
        assertThat(limaView.today()).hasSize(1);

        ArgumentCaptor<TodayQueryWindow> windowCaptor = ArgumentCaptor.forClass(TodayQueryWindow.class);
        verify(activityRepository).findActiveOverdue(any(UUID.class), windowCaptor.capture());
        assertThat(windowCaptor.getValue().startOfTodayUtc()).isEqualTo(Instant.parse("2026-12-27T05:00:00Z"));
        assertThat(windowCaptor.getValue().startOfTomorrowUtc()).isEqualTo(Instant.parse("2026-12-28T05:00:00Z"));
        assertThat(windowCaptor.getValue().excludedCourseIds()).containsExactly(archivedCourseId);

        // UTC (mismo instante, ya es lunes siguiente)
        when(userAccountPort.findActiveById(userId)).thenReturn(Optional.of(
                new UserCredentialsView(userId, "Lucía", "l@u.edu", "hash", "UTC", "WEEKDAY_LONG", null, null)
        ));
        TodayActivitiesView utcView = zonedService.getTodayActivities(userId, true);

        assertThat(utcView.timezone()).isEqualTo("UTC");
        assertThat(utcView.date()).isEqualTo(LocalDate.of(2026, 12, 28));
        assertThat(utcView.weekStart()).isEqualTo(Instant.parse("2026-12-28T00:00:00Z"));
        assertThat(utcView.weekEnd()).isEqualTo(Instant.parse("2027-01-04T00:00:00Z"));
    }
}
