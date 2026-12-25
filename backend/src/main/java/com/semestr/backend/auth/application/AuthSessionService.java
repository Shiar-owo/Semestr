package com.semestr.backend.auth.application;

import com.semestr.backend.auth.domain.model.AuthSessionResult;
import com.semestr.backend.auth.domain.model.AuthUserSummary;
import com.semestr.backend.auth.domain.model.GeneratedAccessToken;
import com.semestr.backend.auth.domain.model.LoginCommand;
import com.semestr.backend.auth.domain.model.LoginRateLimitStatus;
import com.semestr.backend.auth.domain.model.LogoutCommand;
import com.semestr.backend.auth.domain.model.RateLimitDurationFormatter;
import com.semestr.backend.auth.domain.model.RefreshSessionCommand;
import com.semestr.backend.auth.domain.model.RefreshTokenRecord;
import com.semestr.backend.auth.domain.port.in.LoginUseCase;
import com.semestr.backend.auth.domain.port.in.LogoutUseCase;
import com.semestr.backend.auth.domain.port.in.RefreshSessionUseCase;
import com.semestr.backend.auth.domain.port.out.AccessTokenGenerator;
import com.semestr.backend.auth.domain.port.out.ClientIdentifierHasher;
import com.semestr.backend.auth.domain.port.out.LoginRateLimiter;
import com.semestr.backend.auth.domain.port.out.PasswordHasher;
import com.semestr.backend.auth.domain.port.out.RefreshTokenCodec;
import com.semestr.backend.auth.domain.port.out.RefreshTokenRepository;
import com.semestr.backend.shared.domain.UnauthorizedException;
import com.semestr.backend.user.api.UserAccountPort;
import com.semestr.backend.user.api.UserCredentialsView;
import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthSessionService implements LoginUseCase, RefreshSessionUseCase, LogoutUseCase {

    private static final Logger log = LoggerFactory.getLogger(AuthSessionService.class);
    private static final String TOKEN_TYPE_BEARER = "Bearer";

    private final UserAccountPort userAccountPort;
    private final PasswordHasher passwordHasher;
    private final AccessTokenGenerator accessTokenGenerator;
    private final RefreshTokenCodec refreshTokenCodec;
    private final RefreshTokenRepository refreshTokenRepository;
    private final LoginRateLimiter loginRateLimiter;
    private final ClientIdentifierHasher clientIdentifierHasher;
    private final Clock clock;
    private final long refreshTokenTtlSeconds;

    public AuthSessionService(
            UserAccountPort userAccountPort,
            PasswordHasher passwordHasher,
            AccessTokenGenerator accessTokenGenerator,
            RefreshTokenCodec refreshTokenCodec,
            RefreshTokenRepository refreshTokenRepository,
            LoginRateLimiter loginRateLimiter,
            ClientIdentifierHasher clientIdentifierHasher,
            Clock clock,
            @Value("${app.security.jwt.refresh-token-ttl-seconds:2592000}") long refreshTokenTtlSeconds
    ) {
        this.userAccountPort = userAccountPort;
        this.passwordHasher = passwordHasher;
        this.accessTokenGenerator = accessTokenGenerator;
        this.refreshTokenCodec = refreshTokenCodec;
        this.refreshTokenRepository = refreshTokenRepository;
        this.loginRateLimiter = loginRateLimiter;
        this.clientIdentifierHasher = clientIdentifierHasher;
        this.clock = clock;
        this.refreshTokenTtlSeconds = refreshTokenTtlSeconds;
    }

    @Override
    @Transactional
    public AuthSessionResult login(LoginCommand command) {
        String normalizedEmail = normalizeEmail(command.email());
        String clientKey = (command.clientKey() == null || command.clientKey().isBlank())
                ? "unknown"
                : command.clientKey().trim();
        String rateLimitKey = clientKey + "|" + normalizedEmail;

        loginRateLimiter.checkAllowed(rateLimitKey);

        UserCredentialsView user = userAccountPort.findActiveCredentialsByEmail(normalizedEmail)
                .orElse(null);

        if (user == null || command.rawPassword() == null
                || !passwordHasher.matches(command.rawPassword(), user.passwordHash())) {
            LoginRateLimitStatus rateStatus = loginRateLimiter.recordFailure(rateLimitKey);
            String clientHash = clientIdentifierHasher.hashClientKey(clientKey);
            log.warn("auth_login_failed reason=invalid_credentials clientHash={} remainingAttempts={}",
                    clientHash, rateStatus.remainingAttempts());
            if (rateStatus.remainingAttempts() == 1) {
                throw new UnauthorizedException(
                        "Correo o contraseña incorrectos. Te queda 1 intento antes del bloqueo temporal",
                        1,
                        null
                );
            }
            if (rateStatus.remainingAttempts() == 0) {
                throw new UnauthorizedException(
                        "Correo o contraseña incorrectos. Has alcanzado el límite de intentos; inténtalo nuevamente en "
                                + RateLimitDurationFormatter.formatSpanish(rateStatus.retryAfterSeconds()),
                        0,
                        rateStatus.retryAfterSeconds()
                );
            }
            throw new UnauthorizedException("Correo o contraseña incorrectos");
        }

        loginRateLimiter.reset(rateLimitKey);
        AuthSessionResult session = issueSession(user);
        log.info("auth_login_success userId={}", user.id());
        return session;
    }

    @Override
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthSessionResult refresh(RefreshSessionCommand command) {
        if (command.rawRefreshToken() == null || command.rawRefreshToken().isBlank()) {
            throw new UnauthorizedException("El refresh token es obligatorio");
        }

        Instant now = Instant.now(clock);
        String tokenHash = refreshTokenCodec.hashToken(command.rawRefreshToken().trim());
        RefreshTokenRecord existing = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new UnauthorizedException("La sesión es inválida o ha expirado"));

        if (existing.revoked()) {
            // Reuse of a rotated/revoked token indicates potential theft: revoke all active user sessions.
            refreshTokenRepository.revokeAllActiveByUserId(existing.userId(), now);
            log.warn("auth_refresh_reuse_detected userId={}", existing.userId());
            throw new UnauthorizedException("La sesión fue revocada. Inicia sesión nuevamente");
        }

        if (existing.isExpired(now)) {
            refreshTokenRepository.save(existing.revoke(now));
            log.warn("auth_refresh_expired userId={}", existing.userId());
            throw new UnauthorizedException("La sesión ha expirado. Inicia sesión nuevamente");
        }

        UserCredentialsView user = userAccountPort.findActiveById(existing.userId())
                .orElseThrow(() -> new UnauthorizedException("La cuenta de usuario no se encuentra activa"));

        refreshTokenRepository.save(existing.revoke(now));
        AuthSessionResult session = issueSession(user);
        log.info("auth_refresh_success userId={}", user.id());
        return session;
    }

    @Override
    @Transactional
    public void logout(LogoutCommand command) {
        if (command.rawRefreshToken() == null || command.rawRefreshToken().isBlank()) {
            return;
        }
        String tokenHash = refreshTokenCodec.hashToken(command.rawRefreshToken().trim());
        refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(existing -> {
            if (!existing.revoked()) {
                refreshTokenRepository.save(existing.revoke(Instant.now(clock)));
                log.info("auth_logout_success userId={}", existing.userId());
            }
        });
    }

    private AuthSessionResult issueSession(UserCredentialsView user) {
        Instant now = Instant.now(clock);
        GeneratedAccessToken accessToken = accessTokenGenerator.generate(user.id(), user.email());

        String rawRefreshToken = refreshTokenCodec.generateOpaqueToken();
        String refreshTokenHash = refreshTokenCodec.hashToken(rawRefreshToken);

        RefreshTokenRecord refreshRecord = new RefreshTokenRecord(
                UUID.randomUUID(),
                user.id(),
                refreshTokenHash,
                now.plusSeconds(refreshTokenTtlSeconds),
                false,
                now,
                now,
                null
        );
        refreshTokenRepository.save(refreshRecord);

        AuthUserSummary userSummary = new AuthUserSummary(
                user.id(),
                user.name(),
                user.email(),
                user.timezone(),
                user.dateFormat(),
                user.educationLevel(),
                user.defaultReminderMinutes()
        );

        return new AuthSessionResult(
                accessToken.token(),
                TOKEN_TYPE_BEARER,
                accessToken.expiresInSeconds(),
                rawRefreshToken,
                userSummary
        );
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
