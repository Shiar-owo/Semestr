package com.semestr.backend.auth.infrastructure.adapter.out.security;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.semestr.backend.shared.domain.TooManyRequestsException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class InMemoryLoginRateLimiterTest {

    @Test
    void blocksAfterMaxAttemptsWithinWindowAndResetsOnSuccessOrWindowExpiry() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-21T17:00:00Z"));
        InMemoryLoginRateLimiter limiter = new InMemoryLoginRateLimiter(clock, 3, 60);
        String key = "127.0.0.1|user@universidad.edu.pe";

        assertThatCode(() -> limiter.checkAllowed(key)).doesNotThrowAnyException();
        limiter.recordFailure(key);
        limiter.recordFailure(key);
        assertThatCode(() -> limiter.checkAllowed(key)).doesNotThrowAnyException();

        limiter.recordFailure(key);
        assertThatThrownBy(() -> limiter.checkAllowed(key))
                .isInstanceOf(TooManyRequestsException.class);

        clock.advanceSeconds(61);
        assertThatCode(() -> limiter.checkAllowed(key)).doesNotThrowAnyException();

        limiter.recordFailure(key);
        limiter.recordFailure(key);
        limiter.recordFailure(key);
        assertThatThrownBy(() -> limiter.checkAllowed(key))
                .isInstanceOf(TooManyRequestsException.class);

        limiter.reset(key);
        assertThatCode(() -> limiter.checkAllowed(key)).doesNotThrowAnyException();
    }

    private static final class MutableClock extends Clock {

        private Instant current;

        private MutableClock(Instant initial) {
            this.current = initial;
        }

        void advanceSeconds(long seconds) {
            this.current = this.current.plusSeconds(seconds);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current;
        }
    }
}
