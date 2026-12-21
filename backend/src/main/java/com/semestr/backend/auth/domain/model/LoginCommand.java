package com.semestr.backend.auth.domain.model;

public record LoginCommand(
        String email,
        String rawPassword,
        String clientKey
) {
}
