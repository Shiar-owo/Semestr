package com.semestr.backend.user.api;

public interface UserAccountPort {

    RegisteredUserAccount createAccount(CreateUserAccountCommand command);

    boolean existsActiveByEmail(String normalizedEmail);
}
