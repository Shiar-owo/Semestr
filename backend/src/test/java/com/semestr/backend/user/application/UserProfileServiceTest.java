package com.semestr.backend.user.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.domain.model.FieldPatch;
import com.semestr.backend.user.domain.model.UpdateUserProfileCommand;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.model.UserProfile;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class UserProfileServiceTest {

    private static final Instant CREATED_AT = Instant.parse("2026-12-20T10:00:00Z");
    private static final Instant NOW = Instant.parse("2026-12-21T17:00:00Z");

    private UserAccountRepository repository;
    private UserProfileService service;

    @BeforeEach
    void setUp() {
        repository = mock(UserAccountRepository.class);
        Clock fixedClock = Clock.fixed(NOW, ZoneOffset.UTC);
        service = new UserProfileService(repository, fixedClock);
    }

    private static UserAccount sampleAccount(UUID userId) {
        return new UserAccount(
                userId,
                "Ana Torres",
                "ana@universidad.edu.pe",
                "$2a$10$hashed",
                "America/Lima",
                "WEEKDAY_LONG",
                "UNIVERSIDAD",
                60,
                null,
                CREATED_AT,
                CREATED_AT,
                null
        );
    }

    @Test
    void returnsProfileForActiveUser() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId)));

        UserProfile profile = service.getProfile(userId);

        assertThat(profile.id()).isEqualTo(userId);
        assertThat(profile.name()).isEqualTo("Ana Torres");
        assertThat(profile.email()).isEqualTo("ana@universidad.edu.pe");
        assertThat(profile.timezone()).isEqualTo("America/Lima");
        assertThat(profile.dateFormat()).isEqualTo("WEEKDAY_LONG");
        assertThat(profile.educationLevel()).isEqualTo("UNIVERSIDAD");
        assertThat(profile.defaultReminderMinutes()).isEqualTo(60);
    }

    @Test
    void throwsNotFoundWhenUserMissingOnGet() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getProfile(userId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("No se encontró el usuario");
    }

    @Test
    void updatesProfileAndSavesWithCurrentTimestamp() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId)));
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        UserProfile updated = service.updateProfile(new UpdateUserProfileCommand(
                userId,
                FieldPatch.absent(),
                FieldPatch.of("Europe/Madrid"),
                FieldPatch.of("WEEKDAY_SHORT"),
                FieldPatch.of("MAESTRIA"),
                FieldPatch.of(1440)
        ));

        assertThat(updated.timezone()).isEqualTo("Europe/Madrid");
        assertThat(updated.dateFormat()).isEqualTo("WEEKDAY_SHORT");
        assertThat(updated.educationLevel()).isEqualTo("MAESTRIA");
        assertThat(updated.defaultReminderMinutes()).isEqualTo(1440);
        assertThat(updated.name()).isEqualTo("Ana Torres");
        verify(repository).save(any(UserAccount.class));
    }

    @Test
    void skipsSaveWhenNoFieldsProvided() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId)));

        UserProfile result = service.updateProfile(new UpdateUserProfileCommand(
                userId,
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent()
        ));

        assertThat(result.timezone()).isEqualTo("America/Lima");
        verify(repository, never()).save(any());
    }

    @Test
    void throwsNotFoundWhenUserMissingOnUpdate() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.empty());

        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                userId,
                FieldPatch.of("Nuevo Nombre"),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent()
        );

        assertThatThrownBy(() -> service.updateProfile(cmd))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("No se encontró el usuario");
        verify(repository, never()).save(any());
    }
}
