package com.semestr.backend.user.application;

import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.user.api.CreateUserAccountCommand;
import com.semestr.backend.user.api.RegisteredUserAccount;
import com.semestr.backend.user.api.UserAccountPort;
import com.semestr.backend.user.api.UserCredentialsView;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserAccountService implements UserAccountPort {

    private final UserAccountRepository userAccountRepository;
    private final Clock clock;

    public UserAccountService(UserAccountRepository userAccountRepository, Clock clock) {
        this.userAccountRepository = userAccountRepository;
        this.clock = clock;
    }

    @Override
    @Transactional
    public RegisteredUserAccount createAccount(CreateUserAccountCommand command) {
        String normalizedEmail = UserAccount.normalizeEmail(command.email());
        if (userAccountRepository.existsActiveByEmail(normalizedEmail)) {
            throw new ConflictException("Ya existe una cuenta registrada con este correo");
        }

        Instant now = Instant.now(clock);
        UserAccount newUser = UserAccount.register(
                UUID.randomUUID(),
                command.name(),
                normalizedEmail,
                command.passwordHash(),
                command.timezone(),
                now
        );

        UserAccount saved = userAccountRepository.save(newUser);
        return new RegisteredUserAccount(
                saved.id(),
                saved.name(),
                saved.email(),
                saved.timezone(),
                saved.dateFormat(),
                saved.educationLevel(),
                saved.defaultReminderMinutes(),
                saved.createdAt()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsActiveByEmail(String normalizedEmail) {
        return userAccountRepository.existsActiveByEmail(UserAccount.normalizeEmail(normalizedEmail));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UserCredentialsView> findActiveCredentialsByEmail(String email) {
        return userAccountRepository.findActiveByEmail(UserAccount.normalizeEmail(email))
                .map(UserAccountService::toCredentialsView);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UserCredentialsView> findActiveById(UUID userId) {
        return userAccountRepository.findActiveById(userId)
                .map(UserAccountService::toCredentialsView);
    }

    private static UserCredentialsView toCredentialsView(UserAccount account) {
        return new UserCredentialsView(
                account.id(),
                account.name(),
                account.email(),
                account.passwordHash(),
                account.timezone(),
                account.dateFormat(),
                account.educationLevel(),
                account.defaultReminderMinutes()
        );
    }
}
