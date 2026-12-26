package com.semestr.backend.activity.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.FieldPatch;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ActivityTest {

    private static final Instant NOW = Instant.parse("2026-12-23T18:00:00Z");
    private static final Instant DUE = Instant.parse("2026-12-30T23:59:00Z");

    @Test
    void createAppliesSafeDefaultsAndTrimsText() {
        UUID id = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        Activity activity = Activity.create(
                id,
                userId,
                null,
                "  Práctica 1  ",
                "   ",
                null,
                DUE,
                null,
                null,
                null,
                null,
                NOW
        );

        assertThat(activity.id()).isEqualTo(id);
        assertThat(activity.userId()).isEqualTo(userId);
        assertThat(activity.courseId()).isNull();
        assertThat(activity.title()).isEqualTo("Práctica 1");
        assertThat(activity.description()).isNull();
        assertThat(activity.type()).isEqualTo(ActivityType.TAREA);
        assertThat(activity.priority()).isEqualTo(ActivityPriority.MEDIA);
        assertThat(activity.allDay()).isFalse();
        assertThat(activity.status()).isEqualTo(ActivityStatus.PENDIENTE);
        assertThat(activity.completedAt()).isNull();
        assertThat(activity.dueDate()).isEqualTo(DUE);
        assertThat(activity.endDate()).isNull();
        assertThat(activity.remindBeforeMinutes()).isNull();
        assertThat(activity.createdAt()).isEqualTo(NOW);
        assertThat(activity.updatedAt()).isEqualTo(NOW);
        assertThat(activity.deletedAt()).isNull();
    }

    @Test
    void createRejectsBlankTitleOrMissingDueDateOrInvalidEndDate() {
        UUID id = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> Activity.create(id, userId, null, "   ", null, null, DUE, null, null, null, null, NOW))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("título");

        assertThatThrownBy(() -> Activity.create(id, userId, null, "Tarea", null, null, null, null, null, null, null, NOW))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("fecha de entrega");

        assertThatThrownBy(() -> Activity.create(
                id, userId, null, "Examen", null, ActivityType.EXAMEN,
                DUE, DUE.minusSeconds(60), false, ActivityPriority.ALTA, null, NOW
        ))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("fecha de fin");

        assertThatThrownBy(() -> Activity.create(
                id, userId, null, "Tarea", null, null, DUE, null, false, null, -5, NOW
        ))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("recordatorio");
    }

    @Test
    void updateAppliesPartialChangesAndClearsOptionalFieldsWithNull() {
        UUID courseId = UUID.randomUUID();
        Activity initial = Activity.create(
                UUID.randomUUID(),
                UUID.randomUUID(),
                courseId,
                "Informe",
                "Versión inicial",
                ActivityType.TAREA,
                DUE,
                DUE.plusSeconds(3600),
                false,
                ActivityPriority.MEDIA,
                60,
                NOW
        );

        Instant later = NOW.plusSeconds(120);
        UpdateActivityCommand patch = new UpdateActivityCommand(
                initial.id(),
                initial.userId(),
                FieldPatch.of(null),
                FieldPatch.of("Informe final"),
                FieldPatch.of(null),
                FieldPatch.of(ActivityType.PROYECTO),
                FieldPatch.absent(),
                FieldPatch.of(null),
                FieldPatch.of(true),
                FieldPatch.of(ActivityPriority.ALTA),
                FieldPatch.of(null)
        );

        Activity updated = initial.update(patch, later);

        assertThat(updated.courseId()).isNull();
        assertThat(updated.title()).isEqualTo("Informe final");
        assertThat(updated.description()).isNull();
        assertThat(updated.type()).isEqualTo(ActivityType.PROYECTO);
        assertThat(updated.dueDate()).isEqualTo(DUE);
        assertThat(updated.endDate()).isNull();
        assertThat(updated.allDay()).isTrue();
        assertThat(updated.priority()).isEqualTo(ActivityPriority.ALTA);
        assertThat(updated.remindBeforeMinutes()).isNull();
        assertThat(updated.updatedAt()).isEqualTo(later);
    }

    @Test
    void updateRejectsNullRequiredFieldsAndInvalidResultingEndDate() {
        Activity initial = Activity.create(
                UUID.randomUUID(),
                UUID.randomUUID(),
                null,
                "Examen",
                null,
                ActivityType.EXAMEN,
                DUE,
                DUE.plusSeconds(3600),
                false,
                ActivityPriority.ALTA,
                null,
                NOW
        );

        UpdateActivityCommand nullTitle = new UpdateActivityCommand(
                initial.id(), initial.userId(),
                FieldPatch.absent(), FieldPatch.of(null), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent()
        );
        assertThatThrownBy(() -> initial.update(nullTitle, NOW))
                .isInstanceOf(BusinessRuleViolationException.class);

        UpdateActivityCommand nullType = new UpdateActivityCommand(
                initial.id(), initial.userId(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent(),
                FieldPatch.of(null), FieldPatch.absent(), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent()
        );
        assertThatThrownBy(() -> initial.update(nullType, NOW))
                .isInstanceOf(BusinessRuleViolationException.class);

        UpdateActivityCommand dueAfterExistingEnd = new UpdateActivityCommand(
                initial.id(), initial.userId(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.of(DUE.plusSeconds(7200)), FieldPatch.absent(),
                FieldPatch.absent(), FieldPatch.absent(), FieldPatch.absent()
        );
        assertThatThrownBy(() -> initial.update(dueAfterExistingEnd, NOW))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("fecha de fin");
    }

    @Test
    void softDeleteSetsDeletedAtAndUpdatedAt() {
        Activity initial = Activity.create(
                UUID.randomUUID(),
                UUID.randomUUID(),
                null,
                "Exposición",
                null,
                ActivityType.EXPOSICION,
                DUE,
                null,
                false,
                ActivityPriority.BAJA,
                null,
                NOW
        );
        Instant deleteTime = NOW.plusSeconds(600);

        Activity deleted = initial.softDelete(deleteTime);

        assertThat(deleted.deletedAt()).isEqualTo(deleteTime);
        assertThat(deleted.updatedAt()).isEqualTo(deleteTime);
        assertThat(deleted.createdAt()).isEqualTo(NOW);
    }

    @Test
    void allDayOverdueRespectsUserTimezoneBoundary_CA08() {
        ZoneId lima = ZoneId.of("America/Lima"); // UTC-5
        // 2026-12-14 00:00 Lima == 2026-12-14T05:00:00Z
        Activity allDayTask = Activity.create(
                UUID.randomUUID(),
                UUID.randomUUID(),
                null,
                "Ensayo todo el día",
                null,
                ActivityType.TAREA,
                Instant.parse("2026-12-14T05:00:00Z"),
                null,
                true,
                ActivityPriority.MEDIA,
                null,
                NOW
        );

        // 2026-12-15T04:59:59Z es 2026-12-14 23:59:59 en America/Lima, pero ya 2026-12-15 en UTC.
        Instant justBeforeLimaMidnight = Instant.parse("2026-12-15T04:59:59Z");
        assertThat(allDayTask.isOverdue(justBeforeLimaMidnight, lima)).isFalse();
        assertThat(allDayTask.isOverdue(justBeforeLimaMidnight, ZoneOffset.UTC)).isTrue();

        // 2026-12-15T05:00:00Z es 2026-12-15 00:00:00 en America/Lima.
        Instant atLimaMidnight = Instant.parse("2026-12-15T05:00:00Z");
        assertThat(allDayTask.isOverdue(atLimaMidnight, lima)).isTrue();
    }

    @Test
    void examWithEndDateUsesEndDateAsEffectiveDeadline_CA08_RN08() {
        ZoneId lima = ZoneId.of("America/Lima");
        // Examen de 10:00 a 12:00 Lima (15:00Z a 17:00Z)
        Instant start = Instant.parse("2026-12-14T15:00:00Z");
        Instant end = Instant.parse("2026-12-14T17:00:00Z");

        Activity exam = Activity.create(
                UUID.randomUUID(),
                UUID.randomUUID(),
                null,
                "Examen Parcial",
                null,
                ActivityType.EXAMEN,
                start,
                end,
                false,
                ActivityPriority.ALTA,
                null,
                NOW
        );

        assertThat(exam.effectiveDeadline()).isEqualTo(end);
        assertThat(exam.isOverdue(Instant.parse("2026-12-14T16:00:00Z"), lima)).isFalse(); // 11:00 Lima
        assertThat(exam.isOverdue(Instant.parse("2026-12-14T17:00:00Z"), lima)).isFalse(); // 12:00:00 Lima
        assertThat(exam.isOverdue(Instant.parse("2026-12-14T17:00:01Z"), lima)).isTrue();  // 12:00:01 Lima
    }

    @Test
    void createAllowsEndDateEqualToDueDate_RN08() {
        Activity activity = Activity.create(
                UUID.randomUUID(),
                UUID.randomUUID(),
                null,
                "Entrega puntual",
                null,
                ActivityType.TAREA,
                DUE,
                DUE,
                false,
                ActivityPriority.MEDIA,
                null,
                NOW
        );
        assertThat(activity.endDate()).isEqualTo(DUE);
    }

    @Test
    void resolveZoneFallsBackToAmericaLimaWhenInvalid() {
        assertThat(Activity.resolveZone(null)).isEqualTo(ZoneId.of("America/Lima"));
        assertThat(Activity.resolveZone("  ")).isEqualTo(ZoneId.of("America/Lima"));
        assertThat(Activity.resolveZone("Invalid/Zone")).isEqualTo(ZoneId.of("America/Lima"));
        assertThat(Activity.resolveZone("UTC")).isEqualTo(ZoneId.of("UTC"));
    }

    @Test
    void completeAndReopenPreserveDueDateAndToggleOverdue_RN05_RN07() {
        ZoneId lima = ZoneId.of("America/Lima");
        Instant pastDue = Instant.parse("2026-12-10T15:00:00Z");
        Activity overdueTask = Activity.create(
                UUID.randomUUID(), UUID.randomUUID(), null, "Vencida", null,
                ActivityType.TAREA, pastDue, null, false, ActivityPriority.ALTA, null, pastDue.minusSeconds(3600)
        );
        assertThat(overdueTask.isOverdue(NOW, lima)).isTrue();

        Activity completed = overdueTask.complete(NOW);
        assertThat(completed.status()).isEqualTo(ActivityStatus.COMPLETADA);
        assertThat(completed.completedAt()).isEqualTo(NOW);
        assertThat(completed.isOverdue(NOW, lima)).isFalse();
        assertThat(completed.complete(NOW.plusSeconds(60))).isSameAs(completed);

        Instant reopenAt = NOW.plusSeconds(120);
        Activity reopened = completed.reopen(reopenAt);
        assertThat(reopened.status()).isEqualTo(ActivityStatus.PENDIENTE);
        assertThat(reopened.completedAt()).isNull();
        assertThat(reopened.dueDate()).isEqualTo(pastDue);
        assertThat(reopened.isOverdue(reopenAt, lima)).isTrue();
        assertThat(reopened.reopen(reopenAt.plusSeconds(60))).isSameAs(reopened);
    }
}
