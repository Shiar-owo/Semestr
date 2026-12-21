package com.semestr.backend.auth.domain.port.out;

public interface PasswordHasher {

    String hash(String rawPassword);
}
