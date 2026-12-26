package com.semestr.backend.auth.application;

import com.semestr.backend.auth.domain.model.RegisterCommand;
import com.semestr.backend.auth.domain.model.RegisteredUserResult;
import com.semestr.backend.auth.domain.port.in.RegisterUserUseCase;
import com.semestr.backend.auth.domain.port.out.PasswordHasher;
import com.semestr.backend.user.api.CreateUserAccountCommand;
import com.semestr.backend.user.api.RegisteredUserAccount;
import com.semestr.backend.user.api.UserAccountPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class RegisterUserService implements RegisterUserUseCase {

    private static final Logger log = LoggerFactory.getLogger(RegisterUserService.class);
    private static final String DEFAULT_TIMEZONE = "America/Lima";

    private final UserAccountPort userAccountPort;
    private final PasswordHasher passwordHasher;

    public RegisterUserService(UserAccountPort userAccountPort, PasswordHasher passwordHasher) {
        this.userAccountPort = userAccountPort;
        this.passwordHasher = passwordHasher;
    }

    @Override
    public RegisteredUserResult register(RegisterCommand command) {
        command.validateBusinessRules();

        String passwordHash = passwordHasher.hash(command.rawPassword());
        RegisteredUserAccount created = userAccountPort.createAccount(new CreateUserAccountCommand(
                command.name(),
                command.email(),
                passwordHash,
                DEFAULT_TIMEZONE
        ));
        log.info("auth_register_success userId={} timezone={}", created.id(), created.timezone());

        return new RegisteredUserResult(
                created.id(),
                created.name(),
                created.email(),
                created.timezone(),
                created.dateFormat(),
                created.educationLevel(),
                created.defaultReminderMinutes(),
                created.createdAt()
        );
    }
}
