package com.semestr.backend.auth.infrastructure.adapter.out.security;

import com.semestr.backend.auth.domain.model.LoginRateLimitStatus;
import com.semestr.backend.auth.domain.model.RateLimitDurationFormatter;
import com.semestr.backend.auth.domain.port.out.ClientIdentifierHasher;
import com.semestr.backend.auth.domain.port.out.LoginRateLimiter;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class InMemoryLoginRateLimiter implements LoginRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(InMemoryLoginRateLimiter.class);

    private final ConcurrentHashMap<String, Deque<Instant>> attemptsByKey = new ConcurrentHashMap<>();
    private final Clock clock;
    private final ClientIdentifierHasher clientIdentifierHasher;
    private final int maxAttempts;
    private final long windowSeconds;

    InMemoryLoginRateLimiter(
            Clock clock,
            ClientIdentifierHasher clientIdentifierHasher,
            @Value("${app.security.login-rate-limit.max-attempts:5}") int maxAttempts,
            @Value("${app.security.login-rate-limit.window-seconds:900}") long windowSeconds
    ) {
        this.clock = clock;
        this.clientIdentifierHasher = clientIdentifierHasher;
        this.maxAttempts = maxAttempts;
        this.windowSeconds = windowSeconds;
    }

    @Override
    public void checkAllowed(String key) {
        Instant now = Instant.now(clock);
        Deque<Instant> timestamps = attemptsByKey.get(key);
        if (timestamps == null) {
            return;
        }
        synchronized (timestamps) {
            pruneExpired(timestamps, now);
            if (timestamps.size() >= maxAttempts) {
                int separator = key.indexOf('|');
                String clientKey = separator >= 0 ? key.substring(0, separator) : key;
                String clientHash = clientIdentifierHasher.hashClientKey(clientKey);
                long retryAfterSeconds = computeRetryAfterSeconds(timestamps.peekFirst(), now);
                log.warn(
                        "auth_login_rate_limited attempts={} windowSeconds={} clientHash={} retryAfterSeconds={}",
                        timestamps.size(),
                        windowSeconds,
                        clientHash,
                        retryAfterSeconds
                );
                throw new TooManyRequestsException(
                        "Demasiados intentos fallidos de inicio de sesión. Inténtalo nuevamente en "
                                + RateLimitDurationFormatter.formatSpanish(retryAfterSeconds),
                        retryAfterSeconds
                );
            }
        }
    }

    @Override
    public LoginRateLimitStatus recordFailure(String key) {
        Instant now = Instant.now(clock);
        Deque<Instant> timestamps = attemptsByKey.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            pruneExpired(timestamps, now);
            timestamps.addLast(now);
            int remaining = Math.max(0, maxAttempts - timestamps.size());
            long retryAfterSeconds = remaining == 0
                    ? computeRetryAfterSeconds(timestamps.peekFirst(), now)
                    : 0L;
            return new LoginRateLimitStatus(remaining, retryAfterSeconds);
        }
    }

    @Override
    public void reset(String key) {
        attemptsByKey.remove(key);
    }

    private void pruneExpired(Deque<Instant> timestamps, Instant now) {
        Instant cutoff = now.minusSeconds(windowSeconds);
        while (!timestamps.isEmpty() && !timestamps.peekFirst().isAfter(cutoff)) {
            timestamps.pollFirst();
        }
    }

    private long computeRetryAfterSeconds(Instant oldestAttempt, Instant now) {
        if (oldestAttempt == null) {
            return windowSeconds;
        }
        Duration remaining = Duration.between(now, oldestAttempt.plusSeconds(windowSeconds));
        long millis = remaining.toMillis();
        if (millis <= 0L) {
            return 1L;
        }
        return (millis + 999L) / 1000L;
    }
}
