package com.semestr.backend.auth.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.auth.domain.model.RegisterCommand;
import com.semestr.backend.auth.domain.model.RegisteredUserResult;
import com.semestr.backend.auth.domain.port.out.PasswordHasher;
import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.user.api.CreateUserAccountCommand;
import com.semestr.backend.user.api.RegisteredUserAccount;
import com.semestr.backend.user.api.UserAccountPort;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class RegisterUserServiceTest {

    private UserAccountPort userAccountPort;
    private PasswordHasher passwordHasher;
    private RegisterUserService service;

    @BeforeEach
    void setUp() {
        userAccountPort = mock(UserAccountPort.class);
        passwordHasher = mock(PasswordHasher.class);
        service = new RegisterUserService(userAccountPort, passwordHasher);
    }

    @Test
    void registersUserWithHashedPasswordAndDefaultLimaTimezone() {
        UUID userId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-12-21T17:00:00Z");
        when(passwordHasher.hash("ClaveSegura123")).thenReturn("$2a$10$hashed");
        when(userAccountPort.createAccount(any())).thenReturn(new RegisteredUserAccount(
                userId,
                "Ana Torres",
                "ana@universidad.edu.pe",
                "America/Lima",
                "WEEKDAY_LONG",
                null,
                null,
                createdAt
        ));

        RegisteredUserResult result = service.register(new RegisterCommand(
                "Ana Torres",
                "ana@universidad.edu.pe",
                "ClaveSegura123",
                true,
                true
        ));

        assertThat(result.id()).isEqualTo(userId);
        assertThat(result.timezone()).isEqualTo("America/Lima");
        assertThat(result.email()).isEqualTo("ana@universidad.edu.pe");
        assertThat(result.createdAt()).isEqualTo(createdAt);

        ArgumentCaptor<CreateUserAccountCommand> captor = ArgumentCaptor.forClass(CreateUserAccountCommand.class);
        verify(userAccountPort).createAccount(captor.capture());
        assertThat(captor.getValue().passwordHash()).isEqualTo("$2a$10$hashed");
        assertThat(captor.getValue().timezone()).isEqualTo("America/Lima");
    }

    @Test
    void rejectsWhenTermsAreNotAccepted_CA12() {
        RegisterCommand command = new RegisterCommand(
                "Ana Torres",
                "ana@universidad.edu.pe",
                "ClaveSegura123",
                false,
                true
        );

        assertThatThrownBy(() -> service.register(command))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("términos");

        verify(passwordHasher, never()).hash(any());
        verify(userAccountPort, never()).createAccount(any());
    }

    @Test
    void rejectsWhenMinimumAgeIsNotConfirmed_CA12() {
        RegisterCommand command = new RegisterCommand(
                "Ana Torres",
                "ana@universidad.edu.pe",
                "ClaveSegura123",
                true,
                false
        );

        assertThatThrownBy(() -> service.register(command))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("18 años");

        verify(passwordHasher, never()).hash(any());
        verify(userAccountPort, never()).createAccount(any());
    }

    @Test
    void rejectsWhenPasswordLengthIsInvalid() {
        RegisterCommand shortPassword = new RegisterCommand(
                "Ana Torres",
                "ana@universidad.edu.pe",
                "1234567",
                true,
                true
        );

        assertThatThrownBy(() -> service.register(shortPassword))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("entre 8 y 72");

        RegisterCommand longPassword = new RegisterCommand(
                "Ana Torres",
                "ana@universidad.edu.pe",
                "a".repeat(73),
                true,
                true
        );

        assertThatThrownBy(() -> service.register(longPassword))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("entre 8 y 72");
    }

    @Test
    void propagatesConflictWhenEmailAlreadyExists_RN06() {
        when(passwordHasher.hash("ClaveSegura123")).thenReturn("$2a$10$hashed");
        when(userAccountPort.createAccount(any()))
                .thenThrow(new ConflictException("Ya existe una cuenta registrada con este correo"));

        RegisterCommand command = new RegisterCommand(
                "Ana Torres",
                "ana@universidad.edu.pe",
                "ClaveSegura123",
                true,
                true
        );

        assertThatThrownBy(() -> service.register(command))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("correo");
    }
}
