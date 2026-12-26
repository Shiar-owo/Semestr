package com.semestr.backend.user.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

public record UserAccount(
        UUID id,
        String name,
        String email,
        String passwordHash,
        String timezone,
        String dateFormat,
        String educationLevel,
        Integer defaultReminderMinutes,
        String calendarTokenHash,
        Instant createdAt,
        Instant updatedAt,
        Instant deletedAt
) {

    public static final String DEFAULT_TIMEZONE = "America/Lima";
    public static final String DEFAULT_DATE_FORMAT = DateFormatPreference.DEFAULT.name();
    public static final int MAX_NAME_LENGTH = 100;
    public static final int MAX_TIMEZONE_LENGTH = 50;
    public static final int MAX_DEFAULT_REMINDER_MINUTES = 40320;
    public static final int CALENDAR_TOKEN_HASH_LENGTH = 64;

    private static final Set<String> AVAILABLE_ZONE_IDS = ZoneId.getAvailableZoneIds();

    public static UserAccount register(
            UUID id,
            String name,
            String email,
            String passwordHash,
            String timezone,
            Instant now
    ) {
        Objects.requireNonNull(id, "id is required");
        Objects.requireNonNull(now, "now is required");
        String normalizedName = name == null ? "" : name.trim();
        String normalizedEmail = normalizeEmail(email);
        String resolvedTimezone = (timezone == null || timezone.isBlank()) ? DEFAULT_TIMEZONE : timezone.trim();

        return new UserAccount(
                id,
                normalizedName,
                normalizedEmail,
                passwordHash,
                resolvedTimezone,
                DEFAULT_DATE_FORMAT,
                null,
                null,
                null,
                now,
                now,
                null
        );
    }

    public UserAccount updateProfile(UpdateUserProfileCommand command, Instant now) {
        Objects.requireNonNull(command, "command is required");
        Objects.requireNonNull(now, "now is required");

        String nextName = name;
        if (command.name().provided()) {
            nextName = validateName(command.name().value());
        }

        String nextTimezone = timezone;
        if (command.timezone().provided()) {
            nextTimezone = validateTimezone(command.timezone().value());
        }

        String nextDateFormat = dateFormat;
        if (command.dateFormat().provided()) {
            nextDateFormat = DateFormatPreference.fromCode(command.dateFormat().value()).name();
        }

        String nextEducationLevel = educationLevel;
        if (command.educationLevel().provided()) {
            String rawLevel = command.educationLevel().value();
            nextEducationLevel = rawLevel == null ? null : EducationLevel.fromCode(rawLevel.trim()).name();
        }

        Integer nextDefaultReminderMinutes = defaultReminderMinutes;
        if (command.defaultReminderMinutes().provided()) {
            nextDefaultReminderMinutes = validateDefaultReminderMinutes(command.defaultReminderMinutes().value());
        }

        return new UserAccount(
                id,
                nextName,
                email,
                passwordHash,
                nextTimezone,
                nextDateFormat,
                nextEducationLevel,
                nextDefaultReminderMinutes,
                calendarTokenHash,
                createdAt,
                now,
                deletedAt
        );
    }

    public UserAccount withCalendarTokenHash(String tokenHash, Instant now) {
        Objects.requireNonNull(now, "now is required");
        if (tokenHash == null || tokenHash.isBlank() || tokenHash.length() != CALENDAR_TOKEN_HASH_LENGTH) {
            throw new BusinessRuleViolationException("El hash del token de calendario no es válido");
        }
        return new UserAccount(
                id,
                name,
                email,
                passwordHash,
                timezone,
                dateFormat,
                educationLevel,
                defaultReminderMinutes,
                tokenHash,
                createdAt,
                now,
                deletedAt
        );
    }

    public UserAccount revokeCalendarToken(Instant now) {
        Objects.requireNonNull(now, "now is required");
        if (calendarTokenHash == null) {
            return this;
        }
        return new UserAccount(
                id,
                name,
                email,
                passwordHash,
                timezone,
                dateFormat,
                educationLevel,
                defaultReminderMinutes,
                null,
                createdAt,
                now,
                deletedAt
        );
    }

    public static String validateTimezone(String rawTimezone) {
        if (rawTimezone == null || rawTimezone.isBlank()) {
            throw new BusinessRuleViolationException("La zona horaria es obligatoria");
        }
        String trimmed = rawTimezone.trim();
        if (trimmed.length() > MAX_TIMEZONE_LENGTH || !AVAILABLE_ZONE_IDS.contains(trimmed)) {
            throw new BusinessRuleViolationException(
                    "La zona horaria no es válida. Usa un identificador IANA, por ejemplo America/Lima"
            );
        }
        return trimmed;
    }

    private static String validateName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            throw new BusinessRuleViolationException("El nombre es obligatorio");
        }
        String trimmed = rawName.trim();
        if (trimmed.length() > MAX_NAME_LENGTH) {
            throw new BusinessRuleViolationException("El nombre no puede superar los 100 caracteres");
        }
        return trimmed;
    }

    private static Integer validateDefaultReminderMinutes(Integer minutes) {
        if (minutes == null) {
            return null;
        }
        if (minutes < 0 || minutes > MAX_DEFAULT_REMINDER_MINUTES) {
            throw new BusinessRuleViolationException(
                    "La anticipación del recordatorio debe estar entre 0 y 40320 minutos"
            );
        }
        return minutes;
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
