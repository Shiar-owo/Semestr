package com.semestr.backend.user.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.user.api.CreateUserAccountCommand;
import com.semestr.backend.user.api.RegisteredUserAccount;
import com.semestr.backend.user.api.UserCredentialsView;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class UserAccountServiceTest {

    private UserAccountRepository repository;
    private Clock fixedClock;
    private UserAccountService service;

    @BeforeEach
    void setUp() {
        repository = mock(UserAccountRepository.class);
        fixedClock = Clock.fixed(Instant.parse("2026-12-21T17:00:00Z"), ZoneOffset.UTC);
        service = new UserAccountService(repository, fixedClock);
    }

    @Test
    void createsAccountNormalizingEmailAndNameWithDefaultTimezone() {
        when(repository.existsActiveByEmail("ana@universidad.edu.pe")).thenReturn(false);
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        RegisteredUserAccount result = service.createAccount(new CreateUserAccountCommand(
                "  Ana Torres  ",
                "  ANA@Universidad.Edu.Pe ",
                "$2a$10$hashed",
                null
        ));

        assertThat(result.id()).isNotNull();
        assertThat(result.name()).isEqualTo("Ana Torres");
        assertThat(result.email()).isEqualTo("ana@universidad.edu.pe");
        assertThat(result.timezone()).isEqualTo(UserAccount.DEFAULT_TIMEZONE);
        assertThat(result.createdAt()).isEqualTo(Instant.parse("2026-12-21T17:00:00Z"));
    }

    @Test
    void throwsConflictWhenEmailAlreadyExists_RN06() {
        when(repository.existsActiveByEmail("ana@universidad.edu.pe")).thenReturn(true);

        CreateUserAccountCommand command = new CreateUserAccountCommand(
                "Ana Torres",
                "ANA@universidad.edu.pe",
                "$2a$10$hashed",
                "America/Lima"
        );

        assertThatThrownBy(() -> service.createAccount(command))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("correo");

        verify(repository, never()).save(any());
    }

    @Test
    void checksActiveEmailNormalized() {
        when(repository.existsActiveByEmail("ana@universidad.edu.pe")).thenReturn(true);

        assertThat(service.existsActiveByEmail("  Ana@Universidad.Edu.Pe ")).isTrue();
    }

    @Test
    void findsActiveCredentialsByNormalizedEmailAndById() {
        UUID userId = UUID.randomUUID();
        UserAccount account = UserAccount.register(
                userId,
                "Ana Torres",
                "ana@universidad.edu.pe",
                "$2a$10$hash",
                "America/Lima",
                Instant.parse("2026-12-21T17:00:00Z")
        );

        when(repository.findActiveByEmail("ana@universidad.edu.pe")).thenReturn(Optional.of(account));
        when(repository.findActiveById(userId)).thenReturn(Optional.of(account));

        Optional<UserCredentialsView> byEmail = service.findActiveCredentialsByEmail("  ANA@Universidad.Edu.Pe ");
        Optional<UserCredentialsView> byId = service.findActiveById(userId);

        assertThat(byEmail).isPresent();
        assertThat(byEmail.get().id()).isEqualTo(userId);
        assertThat(byEmail.get().passwordHash()).isEqualTo("$2a$10$hash");
        assertThat(byId).isPresent();
        assertThat(byId.get().email()).isEqualTo("ana@universidad.edu.pe");
    }
}
