package com.semestr.backend.auth.domain.model;

import java.time.Instant;
import java.util.UUID;

public record RegisteredUserResult(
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
