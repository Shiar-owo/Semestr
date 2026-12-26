package com.semestr.backend.user.api;

import java.time.Instant;
import java.util.UUID;

public record RegisteredUserAccount(
        UUID id,
        String name,
        String email,
        String timezone,
        String dateFormat,
        String educationLevel,
        Integer defaultReminderMinutes,
        Instant createdAt
) {
}
