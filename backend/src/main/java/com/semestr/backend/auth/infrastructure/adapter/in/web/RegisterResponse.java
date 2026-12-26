package com.semestr.backend.auth.infrastructure.adapter.in.web;

import java.time.Instant;
import java.util.UUID;

public record RegisterResponse(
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
