package com.semestr.backend.calendar.infrastructure.adapter.out.security;

import com.semestr.backend.calendar.domain.port.out.CalendarFeedRateLimiter;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HexFormat;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class InMemoryCalendarFeedRateLimiter implements CalendarFeedRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(InMemoryCalendarFeedRateLimiter.class);
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final HexFormat HEX_FORMAT = HexFormat.of();

    private final ConcurrentHashMap<String, Deque<Instant>> requestsByClient = new ConcurrentHashMap<>();
    private final Clock clock;
    private final byte[] auditHashKey;
    private final int maxRequests;
    private final long windowSeconds;

    InMemoryCalendarFeedRateLimiter(
            Clock clock,
            @Value("${app.security.audit-hash-secret}") String auditHashSecret,
            @Value("${app.security.calendar-rate-limit.max-requests:60}") int maxRequests,
            @Value("${app.security.calendar-rate-limit.window-seconds:60}") long windowSeconds
    ) {
        this.clock = clock;
        this.auditHashKey = auditHashSecret.getBytes(StandardCharsets.UTF_8);
        this.maxRequests = maxRequests;
        this.windowSeconds = windowSeconds;
    }

    @Override
    public void checkAndConsume(String clientKey) {
        Instant now = Instant.now(clock);
        String key = (clientKey == null || clientKey.isBlank()) ? "unknown" : clientKey;
        Deque<Instant> timestamps = requestsByClient.computeIfAbsent(key, ignored -> new ArrayDeque<>());

        synchronized (timestamps) {
            pruneExpired(timestamps, now);
            if (timestamps.size() >= maxRequests) {
                long retryAfterSeconds = computeRetryAfterSeconds(timestamps.peekFirst(), now);
                log.warn(
                        "calendar_feed_rate_limited requests={} windowSeconds={} clientHash={} retryAfterSeconds={}",
                        timestamps.size(),
                        windowSeconds,
                        hashClientKey(key),
                        retryAfterSeconds
                );
                throw new TooManyRequestsException(
                        "Demasiadas solicitudes al calendario ICS. Inténtalo nuevamente en unos segundos",
                        retryAfterSeconds
                );
            }
            timestamps.addLast(now);
        }
    }

    private void pruneExpired(Deque<Instant> timestamps, Instant now) {
        Instant cutoff = now.minusSeconds(windowSeconds);
        while (!timestamps.isEmpty() && !timestamps.peekFirst().isAfter(cutoff)) {
            timestamps.pollFirst();
        }
    }

    private long computeRetryAfterSeconds(Instant oldestRequest, Instant now) {
        if (oldestRequest == null) {
            return windowSeconds;
        }
        Duration remaining = Duration.between(now, oldestRequest.plusSeconds(windowSeconds));
        long millis = remaining.toMillis();
        if (millis <= 0L) {
            return 1L;
        }
        return (millis + 999L) / 1000L;
    }

    private String hashClientKey(String clientKey) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(auditHashKey, HMAC_ALGORITHM));
            byte[] digest = mac.doFinal(clientKey.getBytes(StandardCharsets.UTF_8));
            return HEX_FORMAT.formatHex(digest, 0, 8);
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            return "unavailable";
        }
    }
}
