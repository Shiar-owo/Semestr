package com.semestr.backend.activity.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.FieldPatch;
import java.time.Instant;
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
}
