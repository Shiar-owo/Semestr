package com.semestr.backend.user.domain.model;

import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

public record UserAccount(
        UUID id,
        String name,
        String email,
        String passwordHash,
        String timezone,
        String educationLevel,
        Integer defaultReminderMinutes,
        Instant createdAt,
        Instant updatedAt,
        Instant deletedAt
) {

    public static final String DEFAULT_TIMEZONE = "America/Lima";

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
                null,
                null,
                now,
                now,
                null
        );
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
