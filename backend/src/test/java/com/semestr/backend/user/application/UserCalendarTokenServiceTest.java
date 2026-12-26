package com.semestr.backend.user.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.api.CalendarUserView;
import com.semestr.backend.user.domain.model.GeneratedCalendarToken;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.port.out.CalendarTokenCodec;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class UserCalendarTokenServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-26T20:00:00Z");
    private static final String HASH_1 = "a".repeat(64);
    private static final String HASH_2 = "b".repeat(64);

    private UserAccountRepository repository;
    private CalendarTokenCodec codec;
    private UserCalendarTokenService service;

    @BeforeEach
    void setUp() {
        repository = mock(UserAccountRepository.class);
        codec = mock(CalendarTokenCodec.class);
        service = new UserCalendarTokenService(repository, codec, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static UserAccount sampleAccount(UUID userId, String tokenHash) {
        return new UserAccount(
                userId,
                "Lucía Paredes",
                "lucia@universidad.edu.pe",
                "$2a$10$hashed",
                "America/Lima",
                "WEEKDAY_LONG",
                "UNIVERSIDAD",
                60,
                tokenHash,
                NOW.minusSeconds(3600),
                NOW.minusSeconds(3600),
                null
        );
    }

    @Test
    void generatesInitialTokenAndStoresOnlyHash() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId, null)));
        when(codec.generateOpaqueToken()).thenReturn("raw-token-256bit-aaaaaaaaaaaaaaaaaaaaaaaaaa");
        when(codec.hashToken("raw-token-256bit-aaaaaaaaaaaaaaaaaaaaaaaaaa")).thenReturn(HASH_1);
        when(repository.save(any(UserAccount.class))).thenAnswer(inv -> inv.getArgument(0));

        GeneratedCalendarToken result = service.generateOrRegenerate(userId);

        assertThat(result.token()).isEqualTo("raw-token-256bit-aaaaaaaaaaaaaaaaaaaaaaaaaa");
        assertThat(result.feedPath()).isEqualTo("/api/v1/calendar/raw-token-256bit-aaaaaaaaaaaaaaaaaaaaaaaaaa.ics");
        assertThat(result.generatedAt()).isEqualTo(NOW);
        assertThat(result.regenerated()).isFalse();

        ArgumentCaptor<UserAccount> savedCaptor = ArgumentCaptor.forClass(UserAccount.class);
        verify(repository).save(savedCaptor.capture());
        assertThat(savedCaptor.getValue().calendarTokenHash()).isEqualTo(HASH_1);
    }

    @Test
    void regeneratesExistingTokenReplacingPreviousHash() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId, HASH_1)));
        when(codec.generateOpaqueToken()).thenReturn("new-token-256bit-bbbbbbbbbbbbbbbbbbbbbbbbbb");
        when(codec.hashToken("new-token-256bit-bbbbbbbbbbbbbbbbbbbbbbbbbb")).thenReturn(HASH_2);
        when(repository.save(any(UserAccount.class))).thenAnswer(inv -> inv.getArgument(0));

        GeneratedCalendarToken result = service.generateOrRegenerate(userId);

        assertThat(result.regenerated()).isTrue();
        ArgumentCaptor<UserAccount> savedCaptor = ArgumentCaptor.forClass(UserAccount.class);
        verify(repository).save(savedCaptor.capture());
        assertThat(savedCaptor.getValue().calendarTokenHash()).isEqualTo(HASH_2);
    }

    @Test
    void revokeClearsHashAndIsIdempotent() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId, HASH_1)));

        service.revoke(userId);

        ArgumentCaptor<UserAccount> savedCaptor = ArgumentCaptor.forClass(UserAccount.class);
        verify(repository).save(savedCaptor.capture());
        assertThat(savedCaptor.getValue().calendarTokenHash()).isNull();

        // Already revoked -> no extra save
        UserAccountRepository repo2 = mock(UserAccountRepository.class);
        UserCalendarTokenService service2 = new UserCalendarTokenService(repo2, codec, Clock.fixed(NOW, ZoneOffset.UTC));
        when(repo2.findActiveById(userId)).thenReturn(Optional.of(sampleAccount(userId, null)));
        service2.revoke(userId);
        verify(repo2, never()).save(any());
    }

    @Test
    void lookupReturnsUserTimezoneOrEmptyAndThrowsForMissingUser() {
        UUID userId = UUID.randomUUID();
        when(repository.findActiveByCalendarTokenHash(HASH_1)).thenReturn(Optional.of(sampleAccount(userId, HASH_1)));
        assertThat(service.findActiveByCalendarTokenHash(HASH_1))
                .contains(new CalendarUserView(userId, "America/Lima"));
        assertThat(service.findActiveByCalendarTokenHash(" ")).isEmpty();
        assertThat(service.findActiveByCalendarTokenHash(null)).isEmpty();

        when(repository.findActiveById(userId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.generateOrRegenerate(userId))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.revoke(userId))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
