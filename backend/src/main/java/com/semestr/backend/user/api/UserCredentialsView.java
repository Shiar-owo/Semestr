package com.semestr.backend.user.api;

import java.util.UUID;

public record UserCredentialsView(
        UUID id,
        String name,
        String email,
        String passwordHash,
        String timezone,
        String dateFormat,
        String educationLevel,
        Integer defaultReminderMinutes
) {
}
