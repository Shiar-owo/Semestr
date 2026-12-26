package com.semestr.backend.user.domain.model;

import java.time.Instant;

public record GeneratedCalendarToken(
        String token,
        String feedPath,
        Instant generatedAt,
        boolean regenerated
) {
}
