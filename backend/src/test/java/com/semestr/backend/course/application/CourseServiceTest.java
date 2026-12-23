package com.semestr.backend.course.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.course.api.CourseActivityDeletionAction;
import com.semestr.backend.course.api.CourseActivityPresencePort;
import com.semestr.backend.course.api.CourseDeletedEvent;
import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.CreateCourseCommand;
import com.semestr.backend.course.domain.model.UpdateCourseCommand;
import com.semestr.backend.course.domain.port.out.CourseEventPublisher;
import com.semestr.backend.course.domain.port.out.CourseRepository;
import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.FieldPatch;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class CourseServiceTest {

    private static final Instant CREATED_AT = Instant.parse("2026-12-20T10:00:00Z");
    private static final Instant NOW = Instant.parse("2026-12-22T16:00:00Z");

    private CourseRepository repository;
    private CourseActivityPresencePort activityPresencePort;
    private CourseEventPublisher eventPublisher;
    private CourseService service;

    @BeforeEach
    void setUp() {
        repository = mock(CourseRepository.class);
        activityPresencePort = mock(CourseActivityPresencePort.class);
        eventPublisher = mock(CourseEventPublisher.class);
        Clock fixedClock = Clock.fixed(NOW, ZoneOffset.UTC);
        service = new CourseService(repository, activityPresencePort, eventPublisher, fixedClock);
    }

    private static Course sampleCourse(UUID courseId, UUID userId) {
        return Course.create(courseId, userId, "Cálculo II", "MAT-201", "Dr. Pérez", "2026-II", "Integrales múltiples", "#2563EB", CREATED_AT);
    }

    @Test
    void createsCourseWithGeneratedUuidAndDefaultColor() {
        UUID userId = UUID.randomUUID();
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Course created = service.createCourse(new CreateCourseCommand(
                null, userId, "Física I", null, null, null, null, null
        ));

        assertThat(created.id()).isNotNull();
        assertThat(created.userId()).isEqualTo(userId);
        assertThat(created.description()).isNull();
        assertThat(created.color()).isEqualTo(Course.DEFAULT_COLOR);
        assertThat(created.createdAt()).isEqualTo(NOW);
    }

    @Test
    void createsCourseWithClientProvidedUuid() {
        UUID courseId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(repository.existsById(courseId)).thenReturn(false);
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Course created = service.createCourse(new CreateCourseCommand(
                courseId, userId, "Química", "QUI-101", null, "2026-II", "Química inorgánica", "#059669"
        ));

        assertThat(created.id()).isEqualTo(courseId);
        assertThat(created.description()).isEqualTo("Química inorgánica");
        assertThat(created.color()).isEqualTo("#059669");
    }

    @Test
    void throwsConflictWhenClientUuidAlreadyExists() {
        UUID courseId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(repository.existsById(courseId)).thenReturn(true);

        CreateCourseCommand cmd = new CreateCourseCommand(
                courseId, userId, "Duplicado", null, null, null, null, null
        );

        assertThatThrownBy(() -> service.createCourse(cmd))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Ya existe un curso con el identificador proporcionado");
        verify(repository, never()).save(any());
    }

    @Test
    void listsActiveCoursesForUserWithOptionalArchivedFilter() {
        UUID userId = UUID.randomUUID();
        Course course = sampleCourse(UUID.randomUUID(), userId);
        when(repository.findAllActiveByUserId(userId)).thenReturn(List.of(course));
        when(repository.findAllActiveByUserIdAndArchived(userId, false)).thenReturn(List.of(course));
        when(repository.findAllActiveByUserIdAndArchived(userId, true)).thenReturn(List.of());

        assertThat(service.listCourses(userId, null)).containsExactly(course);
        assertThat(service.listCourses(userId, false)).containsExactly(course);
        assertThat(service.listCourses(userId, true)).isEmpty();
    }

    @Test
    void getsOwnedCourseOrThrowsNotFound() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        Course course = sampleCourse(courseId, userId);
        when(repository.findActiveByIdAndUserId(courseId, userId)).thenReturn(Optional.of(course));

        assertThat(service.getCourse(userId, courseId)).isEqualTo(course);

        UUID otherCourseId = UUID.randomUUID();
        when(repository.findActiveByIdAndUserId(otherCourseId, userId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getCourse(userId, otherCourseId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("No se encontró el curso");
    }

    @Test
    void updatesCourseWhenChangesProvidedAndSkipsSaveWhenEmpty() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        Course current = sampleCourse(courseId, userId);
        when(repository.findActiveByIdAndUserId(courseId, userId)).thenReturn(Optional.of(current));
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Course unchanged = service.updateCourse(new UpdateCourseCommand(
                courseId, userId, null, null, null, null, null, null, null
        ));
        assertThat(unchanged).isEqualTo(current);
        verify(repository, never()).save(any());

        Course updated = service.updateCourse(new UpdateCourseCommand(
                courseId, userId, FieldPatch.of("Cálculo III"), null, null, null, null, FieldPatch.of("#7C3AED"), FieldPatch.of(true)
        ));
        assertThat(updated.name()).isEqualTo("Cálculo III");
        assertThat(updated.color()).isEqualTo("#7C3AED");
        assertThat(updated.archived()).isTrue();
        assertThat(updated.updatedAt()).isEqualTo(NOW);
        verify(repository).save(any(Course.class));
    }

    @Test
    void softDeletesCourseWithoutActivitiesDefaultingToUnlinkEvent() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        Course current = sampleCourse(courseId, userId);
        when(repository.findActiveByIdAndUserId(courseId, userId)).thenReturn(Optional.of(current));
        when(activityPresencePort.countActiveActivitiesByCourseId(userId, courseId)).thenReturn(0L);
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        service.deleteCourse(userId, courseId, null);

        ArgumentCaptor<Course> captor = ArgumentCaptor.forClass(Course.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().deletedAt()).isEqualTo(NOW);
        verify(eventPublisher).publishCourseDeleted(
                new CourseDeletedEvent(courseId, userId, CourseActivityDeletionAction.UNLINK, NOW)
        );
    }

    @Test
    void requiresActivityActionWhenDeletingCourseWithActiveActivities_CUR04() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        Course current = sampleCourse(courseId, userId);
        when(repository.findActiveByIdAndUserId(courseId, userId)).thenReturn(Optional.of(current));
        when(activityPresencePort.countActiveActivitiesByCourseId(userId, courseId)).thenReturn(2L);

        assertThatThrownBy(() -> service.deleteCourse(userId, courseId, null))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("actividades asociadas");
        verify(repository, never()).save(any());
        verify(eventPublisher, never()).publishCourseDeleted(any());

        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        service.deleteCourse(userId, courseId, CourseActivityDeletionAction.DELETE);
        verify(eventPublisher).publishCourseDeleted(
                new CourseDeletedEvent(courseId, userId, CourseActivityDeletionAction.DELETE, NOW)
        );
    }
}
