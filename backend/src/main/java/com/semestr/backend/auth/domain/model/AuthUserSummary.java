package com.semestr.backend.auth.domain.model;

import java.util.UUID;

public record AuthUserSummary(
        UUID id,
        String name,
        String email,
        String timezone,
        String educationLevel,
        Integer defaultReminderMinutes
) {
}
