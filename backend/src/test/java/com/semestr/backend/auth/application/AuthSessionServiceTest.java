package com.semestr.backend.auth.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.auth.domain.model.AuthSessionResult;
import com.semestr.backend.auth.domain.model.GeneratedAccessToken;
import com.semestr.backend.auth.domain.model.LoginCommand;
import com.semestr.backend.auth.domain.model.LoginRateLimitStatus;
import com.semestr.backend.auth.domain.model.LogoutCommand;
import com.semestr.backend.auth.domain.model.RefreshSessionCommand;
import com.semestr.backend.auth.domain.model.RefreshTokenRecord;
import com.semestr.backend.auth.domain.port.out.AccessTokenGenerator;
import com.semestr.backend.auth.domain.port.out.ClientIdentifierHasher;
import com.semestr.backend.auth.domain.port.out.LoginRateLimiter;
import com.semestr.backend.auth.domain.port.out.PasswordHasher;
import com.semestr.backend.auth.domain.port.out.RefreshTokenCodec;
import com.semestr.backend.auth.domain.port.out.RefreshTokenRepository;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import com.semestr.backend.shared.domain.UnauthorizedException;
import com.semestr.backend.user.api.UserAccountPort;
import com.semestr.backend.user.api.UserCredentialsView;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class AuthSessionServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T17:00:00Z");

    private UserAccountPort userAccountPort;
    private PasswordHasher passwordHasher;
    private AccessTokenGenerator accessTokenGenerator;
    private RefreshTokenCodec refreshTokenCodec;
    private RefreshTokenRepository refreshTokenRepository;
    private LoginRateLimiter loginRateLimiter;
    private ClientIdentifierHasher clientIdentifierHasher;
    private AuthSessionService service;

    @BeforeEach
    void setUp() {
        userAccountPort = mock(UserAccountPort.class);
        passwordHasher = mock(PasswordHasher.class);
        accessTokenGenerator = mock(AccessTokenGenerator.class);
        refreshTokenCodec = mock(RefreshTokenCodec.class);
        refreshTokenRepository = mock(RefreshTokenRepository.class);
        loginRateLimiter = mock(LoginRateLimiter.class);
        clientIdentifierHasher = mock(ClientIdentifierHasher.class);
        when(clientIdentifierHasher.hashClientKey(any())).thenReturn("a1b2c3d4e5f6");

        service = new AuthSessionService(
                userAccountPort,
                passwordHasher,
                accessTokenGenerator,
                refreshTokenCodec,
                refreshTokenRepository,
                loginRateLimiter,
                clientIdentifierHasher,
                Clock.fixed(NOW, ZoneOffset.UTC),
                2592000L
        );
    }

    @Test
    void logsInSuccessfullyAndStoresHashedRefreshToken() {
        UUID userId = UUID.randomUUID();
        UserCredentialsView user = new UserCredentialsView(
                userId,
                "Ana Torres",
                "ana@universidad.edu.pe",
                "$2a$10$hash",
                "America/Lima",
                "WEEKDAY_LONG",
                null,
                null
        );

        when(userAccountPort.findActiveCredentialsByEmail("ana@universidad.edu.pe")).thenReturn(Optional.of(user));
        when(passwordHasher.matches("ClaveSegura123", "$2a$10$hash")).thenReturn(true);
        when(accessTokenGenerator.generate(userId, "ana@universidad.edu.pe"))
                .thenReturn(new GeneratedAccessToken("jwt-access-token", 900L));
        when(refreshTokenCodec.generateOpaqueToken()).thenReturn("raw-refresh-token");
        when(refreshTokenCodec.hashToken("raw-refresh-token")).thenReturn("hashed-refresh-token");
        when(refreshTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AuthSessionResult result = service.login(new LoginCommand(
                "  ANA@Universidad.edu.pe ",
                "ClaveSegura123",
                "127.0.0.1"
        ));

        assertThat(result.accessToken()).isEqualTo("jwt-access-token");
        assertThat(result.tokenType()).isEqualTo("Bearer");
        assertThat(result.expiresInSeconds()).isEqualTo(900L);
        assertThat(result.refreshToken()).isEqualTo("raw-refresh-token");
        assertThat(result.user().id()).isEqualTo(userId);

        verify(loginRateLimiter).checkAllowed("127.0.0.1|ana@universidad.edu.pe");
        verify(loginRateLimiter).reset("127.0.0.1|ana@universidad.edu.pe");
        verify(clientIdentifierHasher, never()).hashClientKey(any());

        ArgumentCaptor<RefreshTokenRecord> captor = ArgumentCaptor.forClass(RefreshTokenRecord.class);
        verify(refreshTokenRepository).save(captor.capture());
        assertThat(captor.getValue().tokenHash()).isEqualTo("hashed-refresh-token");
        assertThat(captor.getValue().revoked()).isFalse();
        assertThat(captor.getValue().expiresAt()).isEqualTo(NOW.plusSeconds(2592000L));
    }

    @Test
    void recordsFailureAndThrowsUnauthorizedOnWrongPassword(CapturedOutput output) {
        UUID userId = UUID.randomUUID();
        UserCredentialsView user = new UserCredentialsView(
                userId,
                "Ana Torres",
                "ana@universidad.edu.pe",
                "$2a$10$hash",
                "America/Lima",
                "WEEKDAY_LONG",
                null,
                null
        );
        when(userAccountPort.findActiveCredentialsByEmail("ana@universidad.edu.pe")).thenReturn(Optional.of(user));
        when(passwordHasher.matches("WrongPass", "$2a$10$hash")).thenReturn(false);
        when(loginRateLimiter.recordFailure("10.0.0.1|ana@universidad.edu.pe"))
                .thenReturn(new LoginRateLimitStatus(3, 0L))
                .thenReturn(new LoginRateLimitStatus(1, 0L))
                .thenReturn(new LoginRateLimitStatus(0, 900L));

        assertThatThrownBy(() -> service.login(new LoginCommand("ana@universidad.edu.pe", "WrongPass", "10.0.0.1")))
                .isInstanceOf(UnauthorizedException.class)
                .satisfies(ex -> {
                    UnauthorizedException unauthorized = (UnauthorizedException) ex;
                    assertThat(unauthorized.getMessage()).isEqualTo("Correo o contraseña incorrectos");
                    assertThat(unauthorized.getRemainingAttempts()).isNull();
                    assertThat(unauthorized.getRetryAfterSeconds()).isNull();
                });

        assertThatThrownBy(() -> service.login(new LoginCommand("ana@universidad.edu.pe", "WrongPass", "10.0.0.1")))
                .isInstanceOf(UnauthorizedException.class)
                .satisfies(ex -> {
                    UnauthorizedException unauthorized = (UnauthorizedException) ex;
                    assertThat(unauthorized.getMessage()).contains("1 intento");
                    assertThat(unauthorized.getRemainingAttempts()).isEqualTo(1);
                    assertThat(unauthorized.getRetryAfterSeconds()).isNull();
                });

        assertThatThrownBy(() -> service.login(new LoginCommand("ana@universidad.edu.pe", "WrongPass", "10.0.0.1")))
                .isInstanceOf(UnauthorizedException.class)
                .satisfies(ex -> {
                    UnauthorizedException unauthorized = (UnauthorizedException) ex;
                    assertThat(unauthorized.getMessage()).contains("15 minutos");
                    assertThat(unauthorized.getRemainingAttempts()).isZero();
                    assertThat(unauthorized.getRetryAfterSeconds()).isEqualTo(900L);
                });

        verify(clientIdentifierHasher, org.mockito.Mockito.times(3)).hashClientKey("10.0.0.1");
        verify(refreshTokenRepository, never()).save(any());
        assertThat(output.getOut())
                .contains("auth_login_failed reason=invalid_credentials clientHash=a1b2c3d4e5f6 remainingAttempts=3")
                .doesNotContain("10.0.0.1")
                .doesNotContain("ana@universidad.edu.pe");
    }

    @Test
    void throwsTooManyRequestsWhenRateLimited() {
        doThrow(new TooManyRequestsException("Demasiados intentos"))
                .when(loginRateLimiter).checkAllowed("10.0.0.1|ana@universidad.edu.pe");

        assertThatThrownBy(() -> service.login(new LoginCommand("ana@universidad.edu.pe", "Clave123", "10.0.0.1")))
                .isInstanceOf(TooManyRequestsException.class);

        verify(userAccountPort, never()).findActiveCredentialsByEmail(any());
    }

    @Test
    void refreshesSessionRotatingTokensAndRevokingPrevious() {
        UUID userId = UUID.randomUUID();
        RefreshTokenRecord existing = new RefreshTokenRecord(
                UUID.randomUUID(),
                userId,
                "old-hash",
                NOW.plusSeconds(3600),
                false,
                NOW.minusSeconds(60),
                NOW.minusSeconds(60),
                null
        );
        UserCredentialsView user = new UserCredentialsView(
                userId,
                "Ana Torres",
                "ana@universidad.edu.pe",
                "$2a$10$hash",
                "America/Lima",
                "WEEKDAY_LONG",
                null,
                null
        );

        when(refreshTokenCodec.hashToken("old-raw")).thenReturn("old-hash");
        when(refreshTokenRepository.findByTokenHash("old-hash")).thenReturn(Optional.of(existing));
        when(userAccountPort.findActiveById(userId)).thenReturn(Optional.of(user));
        when(accessTokenGenerator.generate(userId, "ana@universidad.edu.pe"))
                .thenReturn(new GeneratedAccessToken("new-jwt", 900L));
        when(refreshTokenCodec.generateOpaqueToken()).thenReturn("new-raw");
        when(refreshTokenCodec.hashToken("new-raw")).thenReturn("new-hash");
        when(refreshTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AuthSessionResult result = service.refresh(new RefreshSessionCommand("old-raw"));

        assertThat(result.accessToken()).isEqualTo("new-jwt");
        assertThat(result.refreshToken()).isEqualTo("new-raw");

        ArgumentCaptor<RefreshTokenRecord> captor = ArgumentCaptor.forClass(RefreshTokenRecord.class);
        verify(refreshTokenRepository, org.mockito.Mockito.times(2)).save(captor.capture());
        assertThat(captor.getAllValues().get(0).revoked()).isTrue();
        assertThat(captor.getAllValues().get(0).tokenHash()).isEqualTo("old-hash");
        assertThat(captor.getAllValues().get(1).revoked()).isFalse();
        assertThat(captor.getAllValues().get(1).tokenHash()).isEqualTo("new-hash");
    }

    @Test
    void revokesAllUserTokensWhenReusingRevokedRefreshToken() {
        UUID userId = UUID.randomUUID();
        RefreshTokenRecord revokedToken = new RefreshTokenRecord(
                UUID.randomUUID(),
                userId,
                "revoked-hash",
                NOW.plusSeconds(3600),
                true,
                NOW.minusSeconds(120),
                NOW.minusSeconds(60),
                null
        );

        when(refreshTokenCodec.hashToken("reused-raw")).thenReturn("revoked-hash");
        when(refreshTokenRepository.findByTokenHash("revoked-hash")).thenReturn(Optional.of(revokedToken));

        assertThatThrownBy(() -> service.refresh(new RefreshSessionCommand("reused-raw")))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("revocada");

        verify(refreshTokenRepository).revokeAllActiveByUserId(userId, NOW);
    }

    @Test
    void rejectsExpiredRefreshTokenAndMarksItRevoked() {
        UUID userId = UUID.randomUUID();
        RefreshTokenRecord expiredToken = new RefreshTokenRecord(
                UUID.randomUUID(),
                userId,
                "expired-hash",
                NOW.minusSeconds(1),
                false,
                NOW.minusSeconds(3600),
                NOW.minusSeconds(3600),
                null
        );

        when(refreshTokenCodec.hashToken("expired-raw")).thenReturn("expired-hash");
        when(refreshTokenRepository.findByTokenHash("expired-hash")).thenReturn(Optional.of(expiredToken));

        assertThatThrownBy(() -> service.refresh(new RefreshSessionCommand("expired-raw")))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("expirado");

        ArgumentCaptor<RefreshTokenRecord> captor = ArgumentCaptor.forClass(RefreshTokenRecord.class);
        verify(refreshTokenRepository).save(captor.capture());
        assertThat(captor.getValue().revoked()).isTrue();
    }

    @Test
    void logsOutIdempotentlyAndRevokesActiveToken() {
        UUID userId = UUID.randomUUID();
        RefreshTokenRecord activeToken = new RefreshTokenRecord(
                UUID.randomUUID(),
                userId,
                "active-hash",
                NOW.plusSeconds(3600),
                false,
                NOW.minusSeconds(60),
                NOW.minusSeconds(60),
                null
        );

        when(refreshTokenCodec.hashToken("active-raw")).thenReturn("active-hash");
        when(refreshTokenRepository.findByTokenHash("active-hash")).thenReturn(Optional.of(activeToken));

        service.logout(new LogoutCommand("active-raw"));

        ArgumentCaptor<RefreshTokenRecord> captor = ArgumentCaptor.forClass(RefreshTokenRecord.class);
        verify(refreshTokenRepository).save(captor.capture());
        assertThat(captor.getValue().revoked()).isTrue();

        when(refreshTokenCodec.hashToken("unknown-raw")).thenReturn("unknown-hash");
        when(refreshTokenRepository.findByTokenHash("unknown-hash")).thenReturn(Optional.empty());
        service.logout(new LogoutCommand("unknown-raw"));
    }
}
