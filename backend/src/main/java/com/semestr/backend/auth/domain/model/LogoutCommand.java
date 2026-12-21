package com.semestr.backend.auth.domain.model;

public record LogoutCommand(
        String rawRefreshToken
) {
}
