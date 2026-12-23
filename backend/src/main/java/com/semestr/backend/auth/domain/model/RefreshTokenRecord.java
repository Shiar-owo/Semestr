package com.semestr.backend.auth.domain.model;

import java.time.Instant;
import java.util.UUID;

public record RefreshTokenRecord(
        UUID id,
        UUID userId,
        String tokenHash,
        Instant expiresAt,
        boolean revoked,
        Instant createdAt,
        Instant updatedAt,
        Instant deletedAt
) {

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }

    public RefreshTokenRecord revoke(Instant now) {
        return new RefreshTokenRecord(
                id,
                userId,
                tokenHash,
                expiresAt,
                true,
                createdAt,
                now,
                deletedAt
        );
    }
}
