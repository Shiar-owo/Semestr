package com.semestr.backend.auth.domain.model;

public record LoginRateLimitStatus(
        int remainingAttempts,
        long retryAfterSeconds
) {
}
