package com.semestr.backend.user.api;

public record CreateUserAccountCommand(
        String name,
        String email,
        String passwordHash,
        String timezone
) {
}
