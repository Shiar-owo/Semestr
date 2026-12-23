package com.semestr.backend.auth.domain.model;

public record GeneratedAccessToken(
        String token,
        long expiresInSeconds
) {
}
