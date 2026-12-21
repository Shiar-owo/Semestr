package com.semestr.backend.auth.domain.model;

public record AuthSessionResult(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        String refreshToken,
        AuthUserSummary user
) {
}
