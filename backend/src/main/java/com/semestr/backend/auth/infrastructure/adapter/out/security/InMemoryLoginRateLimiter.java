package com.semestr.backend.auth.infrastructure.adapter.out.security;

import com.semestr.backend.auth.domain.port.out.ClientIdentifierHasher;
import com.semestr.backend.auth.domain.port.out.LoginRateLimiter;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import java.time.Clock;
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
                log.warn(
                        "auth_login_rate_limited attempts={} windowSeconds={} clientHash={}",
                        timestamps.size(),
                        windowSeconds,
                        clientHash
                );
                throw new TooManyRequestsException(
                        "Demasiados intentos fallidos de inicio de sesión. Inténtalo nuevamente más tarde"
                );
            }
        }
    }

    @Override
    public void recordFailure(String key) {
        Instant now = Instant.now(clock);
        Deque<Instant> timestamps = attemptsByKey.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            pruneExpired(timestamps, now);
            timestamps.addLast(now);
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
}
