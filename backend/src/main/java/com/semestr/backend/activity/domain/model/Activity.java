package com.semestr.backend.activity.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;
import java.util.UUID;

public record Activity(
        UUID id,
        UUID userId,
        UUID courseId,
        String title,
        String description,
        ActivityType type,
        Instant dueDate,
        Instant endDate,
        boolean allDay,
        ActivityPriority priority,
        ActivityStatus status,
        Instant completedAt,
        Integer remindBeforeMinutes,
        Instant createdAt,
        Instant updatedAt,
        Instant deletedAt
) {

    public static final int MAX_TITLE_LENGTH = 200;
    public static final int MAX_DESCRIPTION_LENGTH = 5000;
    public static final ActivityType DEFAULT_TYPE = ActivityType.TAREA;
    public static final ActivityPriority DEFAULT_PRIORITY = ActivityPriority.MEDIA;
    public static final ZoneId DEFAULT_TIMEZONE = ZoneId.of("America/Lima");

    public static ZoneId resolveZone(String rawTimezone) {
        if (rawTimezone == null || rawTimezone.isBlank()) {
            return DEFAULT_TIMEZONE;
        }
        try {
            return ZoneId.of(rawTimezone.trim());
        } catch (DateTimeException ex) {
            return DEFAULT_TIMEZONE;
        }
    }

    public static Activity create(
            UUID id,
            UUID userId,
            UUID courseId,
            String title,
            String description,
            ActivityType type,
            Instant dueDate,
            Instant endDate,
            Boolean allDay,
            ActivityPriority priority,
            Integer remindBeforeMinutes,
            Instant now
    ) {
        Objects.requireNonNull(id, "id is required");
        Objects.requireNonNull(userId, "userId is required");
        Objects.requireNonNull(now, "now is required");

        String validTitle = validateTitle(title);
        String validDescription = normalizeOptionalText(
                description,
                MAX_DESCRIPTION_LENGTH,
                "La descripción de la actividad no puede superar los 5000 caracteres"
        );
        ActivityType effectiveType = type != null ? type : DEFAULT_TYPE;
        Instant validDueDate = validateDueDate(dueDate);
        validateEndDate(validDueDate, endDate);
        boolean effectiveAllDay = Boolean.TRUE.equals(allDay);
        ActivityPriority effectivePriority = priority != null ? priority : DEFAULT_PRIORITY;
        validateRemindBeforeMinutes(remindBeforeMinutes);

        return new Activity(
                id,
                userId,
                courseId,
                validTitle,
                validDescription,
                effectiveType,
                validDueDate,
                endDate,
                effectiveAllDay,
                effectivePriority,
                ActivityStatus.PENDIENTE,
                null,
                remindBeforeMinutes,
                now,
                now,
                null
        );
    }

    public Activity update(UpdateActivityCommand command, Instant now) {
        Objects.requireNonNull(command, "command is required");
        Objects.requireNonNull(now, "now is required");

        UUID nextCourseId = command.courseId().provided() ? command.courseId().value() : courseId;
        String nextTitle = command.title().provided() ? validateTitle(command.title().value()) : title;
        String nextDescription = command.description().provided()
                ? normalizeOptionalText(
                        command.description().value(),
                        MAX_DESCRIPTION_LENGTH,
                        "La descripción de la actividad no puede superar los 5000 caracteres"
                )
                : description;

        ActivityType nextType = type;
        if (command.type().provided()) {
            if (command.type().value() == null) {
                throw new BusinessRuleViolationException("El tipo de actividad no puede ser nulo");
            }
            nextType = command.type().value();
        }

        Instant nextDueDate = command.dueDate().provided()
                ? validateDueDate(command.dueDate().value())
                : dueDate;
        Instant nextEndDate = command.endDate().provided() ? command.endDate().value() : endDate;
        validateEndDate(nextDueDate, nextEndDate);

        boolean nextAllDay = allDay;
        if (command.allDay().provided()) {
            if (command.allDay().value() == null) {
                throw new BusinessRuleViolationException("El indicador de todo el día no puede ser nulo");
            }
            nextAllDay = command.allDay().value();
        }

        ActivityPriority nextPriority = priority;
        if (command.priority().provided()) {
            if (command.priority().value() == null) {
                throw new BusinessRuleViolationException("La prioridad de la actividad no puede ser nula");
            }
            nextPriority = command.priority().value();
        }

        Integer nextRemindBeforeMinutes = command.remindBeforeMinutes().provided()
                ? command.remindBeforeMinutes().value()
                : remindBeforeMinutes;
        validateRemindBeforeMinutes(nextRemindBeforeMinutes);

        return new Activity(
                id,
                userId,
                nextCourseId,
                nextTitle,
                nextDescription,
                nextType,
                nextDueDate,
                nextEndDate,
                nextAllDay,
                nextPriority,
                status,
                completedAt,
                nextRemindBeforeMinutes,
                createdAt,
                now,
                deletedAt
        );
    }

    public Instant effectiveDeadline() {
        return endDate != null ? endDate : dueDate;
    }

    /**
     * Evalúa dinámicamente RN-04 (nunca se persiste como estado en BD):
     * - Actividades completadas nunca están atrasadas.
     * - Fecha límite efectiva: endDate si existe, o dueDate en caso contrario.
     * - Si allDay es true, vence al terminar ese día en la zona horaria del usuario.
     */
    public boolean isOverdue(Instant now, ZoneId userZone) {
        Objects.requireNonNull(now, "now is required");
        if (status != ActivityStatus.PENDIENTE) {
            return false;
        }
        ZoneId zone = userZone != null ? userZone : DEFAULT_TIMEZONE;
        Instant deadline = effectiveDeadline();
        if (allDay) {
            LocalDate nowDate = now.atZone(zone).toLocalDate();
            LocalDate dueLocalDate = deadline.atZone(zone).toLocalDate();
            return nowDate.isAfter(dueLocalDate);
        }
        return deadline.isBefore(now);
    }

    public Activity complete(Instant now) {
        Objects.requireNonNull(now, "now is required");
        if (status == ActivityStatus.COMPLETADA && completedAt != null) {
            return this;
        }
        return new Activity(
                id,
                userId,
                courseId,
                title,
                description,
                type,
                dueDate,
                endDate,
                allDay,
                priority,
                ActivityStatus.COMPLETADA,
                now,
                remindBeforeMinutes,
                createdAt,
                now,
                deletedAt
        );
    }

    public Activity reopen(Instant now) {
        Objects.requireNonNull(now, "now is required");
        if (status == ActivityStatus.PENDIENTE && completedAt == null) {
            return this;
        }
        return new Activity(
                id,
                userId,
                courseId,
                title,
                description,
                type,
                dueDate,
                endDate,
                allDay,
                priority,
                ActivityStatus.PENDIENTE,
                null,
                remindBeforeMinutes,
                createdAt,
                now,
                deletedAt
        );
    }

    public Activity softDelete(Instant now) {
        Objects.requireNonNull(now, "now is required");
        return new Activity(
                id,
                userId,
                courseId,
                title,
                description,
                type,
                dueDate,
                endDate,
                allDay,
                priority,
                status,
                completedAt,
                remindBeforeMinutes,
                createdAt,
                now,
                now
        );
    }

    private static String validateTitle(String rawTitle) {
        if (rawTitle == null || rawTitle.isBlank()) {
            throw new BusinessRuleViolationException("El título de la actividad es obligatorio");
        }
        String trimmed = rawTitle.trim();
        if (trimmed.length() > MAX_TITLE_LENGTH) {
            throw new BusinessRuleViolationException("El título de la actividad no puede superar los 200 caracteres");
        }
        return trimmed;
    }

    private static String normalizeOptionalText(String rawValue, int maxLength, String maxLengthMessage) {
        if (rawValue == null || rawValue.isBlank()) {
            return null;
        }
        String trimmed = rawValue.trim();
        if (trimmed.length() > maxLength) {
            throw new BusinessRuleViolationException(maxLengthMessage);
        }
        return trimmed;
    }

    private static Instant validateDueDate(Instant dueDate) {
        if (dueDate == null) {
            throw new BusinessRuleViolationException("La fecha de entrega es obligatoria");
        }
        return dueDate;
    }

    private static void validateEndDate(Instant dueDate, Instant endDate) {
        if (endDate != null && endDate.isBefore(dueDate)) {
            throw new BusinessRuleViolationException(
                    "La fecha de fin debe ser igual o posterior a la fecha de entrega"
            );
        }
    }

    private static void validateRemindBeforeMinutes(Integer remindBeforeMinutes) {
        if (remindBeforeMinutes != null && remindBeforeMinutes < 0) {
            throw new BusinessRuleViolationException("La anticipación del recordatorio no puede ser negativa");
        }
    }
}
