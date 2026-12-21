package com.semestr.backend.auth.domain.model;

public record RefreshSessionCommand(
        String rawRefreshToken
) {
}
