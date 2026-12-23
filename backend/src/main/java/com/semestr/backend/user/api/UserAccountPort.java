package com.semestr.backend.user.api;

import java.util.Optional;
import java.util.UUID;

public interface UserAccountPort {

    RegisteredUserAccount createAccount(CreateUserAccountCommand command);

    boolean existsActiveByEmail(String normalizedEmail);

    Optional<UserCredentialsView> findActiveCredentialsByEmail(String email);

    Optional<UserCredentialsView> findActiveById(UUID userId);
}
