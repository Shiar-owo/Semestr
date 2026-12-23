package com.semestr.backend.course.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

public record Course(
        UUID id,
        UUID userId,
        String name,
        String code,
        String professor,
        String period,
        String description,
        String color,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        Instant deletedAt
) {

    public static final String DEFAULT_COLOR = "#2563EB";
    public static final int MAX_NAME_LENGTH = 120;
    public static final int MAX_CODE_LENGTH = 30;
    public static final int MAX_PROFESSOR_LENGTH = 120;
    public static final int MAX_PERIOD_LENGTH = 30;
    public static final int MAX_DESCRIPTION_LENGTH = 1000;

    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#[0-9A-Fa-f]{6}$");

    public static Course create(
            UUID id,
            UUID userId,
            String name,
            String code,
            String professor,
            String period,
            String description,
            String color,
            Instant now
    ) {
        Objects.requireNonNull(id, "id is required");
        Objects.requireNonNull(userId, "userId is required");
        Objects.requireNonNull(now, "now is required");

        return new Course(
                id,
                userId,
                validateName(name),
                normalizeOptionalText(code, MAX_CODE_LENGTH, "El código del curso no puede superar los 30 caracteres"),
                normalizeOptionalText(professor, MAX_PROFESSOR_LENGTH, "El nombre del profesor no puede superar los 120 caracteres"),
                normalizeOptionalText(period, MAX_PERIOD_LENGTH, "El período no puede superar los 30 caracteres"),
                normalizeOptionalText(description, MAX_DESCRIPTION_LENGTH, "La descripción del curso no puede superar los 1000 caracteres"),
                normalizeColorOnCreate(color),
                false,
                now,
                now,
                null
        );
    }

    public Course update(UpdateCourseCommand command, Instant now) {
        Objects.requireNonNull(command, "command is required");
        Objects.requireNonNull(now, "now is required");

        String nextName = command.name().provided() ? validateName(command.name().value()) : name;
        String nextCode = command.code().provided()
                ? normalizeOptionalText(command.code().value(), MAX_CODE_LENGTH, "El código del curso no puede superar los 30 caracteres")
                : code;
        String nextProfessor = command.professor().provided()
                ? normalizeOptionalText(command.professor().value(), MAX_PROFESSOR_LENGTH, "El nombre del profesor no puede superar los 120 caracteres")
                : professor;
        String nextPeriod = command.period().provided()
                ? normalizeOptionalText(command.period().value(), MAX_PERIOD_LENGTH, "El período no puede superar los 30 caracteres")
                : period;
        String nextDescription = command.description().provided()
                ? normalizeOptionalText(command.description().value(), MAX_DESCRIPTION_LENGTH, "La descripción del curso no puede superar los 1000 caracteres")
                : description;
        String nextColor = command.color().provided() ? validateColor(command.color().value()) : color;
        boolean nextArchived = archived;
        if (command.archived().provided()) {
            if (command.archived().value() == null) {
                throw new BusinessRuleViolationException("El estado archivado no puede ser nulo");
            }
            nextArchived = command.archived().value();
        }

        return new Course(
                id,
                userId,
                nextName,
                nextCode,
                nextProfessor,
                nextPeriod,
                nextDescription,
                nextColor,
                nextArchived,
                createdAt,
                now,
                deletedAt
        );
    }

    public Course softDelete(Instant now) {
        Objects.requireNonNull(now, "now is required");
        return new Course(
                id,
                userId,
                name,
                code,
                professor,
                period,
                description,
                color,
                archived,
                createdAt,
                now,
                now
        );
    }

    private static String validateName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            throw new BusinessRuleViolationException("El nombre del curso es obligatorio");
        }
        String trimmed = rawName.trim();
        if (trimmed.length() > MAX_NAME_LENGTH) {
            throw new BusinessRuleViolationException("El nombre del curso no puede superar los 120 caracteres");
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

    private static String normalizeColorOnCreate(String rawColor) {
        if (rawColor == null || rawColor.isBlank()) {
            return DEFAULT_COLOR;
        }
        return validateColor(rawColor);
    }

    public static String validateColor(String rawColor) {
        if (rawColor == null || rawColor.isBlank()) {
            throw new BusinessRuleViolationException("El color debe tener formato hexadecimal #RRGGBB");
        }
        String trimmed = rawColor.trim();
        if (!HEX_COLOR_PATTERN.matcher(trimmed).matches()) {
            throw new BusinessRuleViolationException("El color debe tener formato hexadecimal #RRGGBB");
        }
        return trimmed.toUpperCase(Locale.ROOT);
    }
}
