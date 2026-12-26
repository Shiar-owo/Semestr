package com.semestr.backend.user.application;

import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.api.CalendarTokenLookupPort;
import com.semestr.backend.user.api.CalendarUserView;
import com.semestr.backend.user.domain.model.GeneratedCalendarToken;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.port.in.GenerateCalendarTokenUseCase;
import com.semestr.backend.user.domain.port.in.RevokeCalendarTokenUseCase;
import com.semestr.backend.user.domain.port.out.CalendarTokenCodec;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserCalendarTokenService implements
        GenerateCalendarTokenUseCase,
        RevokeCalendarTokenUseCase,
        CalendarTokenLookupPort {

    private static final Logger log = LoggerFactory.getLogger(UserCalendarTokenService.class);
    private static final String USER_NOT_FOUND_MESSAGE = "No se encontró el usuario";

    private final UserAccountRepository userAccountRepository;
    private final CalendarTokenCodec calendarTokenCodec;
    private final Clock clock;

    public UserCalendarTokenService(
            UserAccountRepository userAccountRepository,
            CalendarTokenCodec calendarTokenCodec,
            Clock clock
    ) {
        this.userAccountRepository = userAccountRepository;
        this.calendarTokenCodec = calendarTokenCodec;
        this.clock = clock;
    }

    @Override
    @Transactional
    public GeneratedCalendarToken generateOrRegenerate(UUID userId) {
        UserAccount current = userAccountRepository.findActiveById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(USER_NOT_FOUND_MESSAGE));

        boolean regenerated = current.calendarTokenHash() != null;
        String rawToken = calendarTokenCodec.generateOpaqueToken();
        String tokenHash = calendarTokenCodec.hashToken(rawToken);
        Instant now = Instant.now(clock);

        userAccountRepository.save(current.withCalendarTokenHash(tokenHash, now));
        log.info("user_calendar_token_generated userId={} regenerated={}", userId, regenerated);

        return new GeneratedCalendarToken(
                rawToken,
                "/api/v1/calendar/" + rawToken + ".ics",
                now,
                regenerated
        );
    }

    @Override
    @Transactional
    public void revoke(UUID userId) {
        UserAccount current = userAccountRepository.findActiveById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(USER_NOT_FOUND_MESSAGE));

        boolean hadToken = current.calendarTokenHash() != null;
        if (hadToken) {
            userAccountRepository.save(current.revokeCalendarToken(Instant.now(clock)));
        }
        log.info("user_calendar_token_revoked userId={} hadToken={}", userId, hadToken);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<CalendarUserView> findActiveByCalendarTokenHash(String tokenHash) {
        if (tokenHash == null || tokenHash.isBlank()) {
            return Optional.empty();
        }
        return userAccountRepository.findActiveByCalendarTokenHash(tokenHash)
                .map(account -> new CalendarUserView(account.id(), account.timezone()));
    }
}
