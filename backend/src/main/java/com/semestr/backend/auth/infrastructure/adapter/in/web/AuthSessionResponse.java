package com.semestr.backend.auth.infrastructure.adapter.in.web;

public record AuthSessionResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        String refreshToken,
        AuthUserResponse user
) {
}
