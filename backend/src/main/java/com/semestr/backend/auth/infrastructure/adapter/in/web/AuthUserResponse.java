package com.semestr.backend.auth.infrastructure.adapter.in.web;

import java.util.UUID;

public record AuthUserResponse(
        UUID id,
        String name,
        String email,
        String timezone,
        String dateFormat,
        String educationLevel,
        Integer defaultReminderMinutes
) {
}
