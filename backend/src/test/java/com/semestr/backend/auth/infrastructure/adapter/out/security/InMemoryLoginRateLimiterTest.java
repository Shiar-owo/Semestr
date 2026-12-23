package com.semestr.backend.auth.infrastructure.adapter.out.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.semestr.backend.shared.domain.TooManyRequestsException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class InMemoryLoginRateLimiterTest {

    @Test
    void blocksAfterMaxAttemptsWithinWindowAndResetsOnSuccessOrWindowExpiry(CapturedOutput output) {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-21T17:00:00Z"));
        HmacClientIdentifierHasher hasher = new HmacClientIdentifierHasher("test-audit-secret-key-minimum-16");
        InMemoryLoginRateLimiter limiter = new InMemoryLoginRateLimiter(clock, hasher, 3, 60);
        String key = "127.0.0.1|user@universidad.edu.pe";

        assertThatCode(() -> limiter.checkAllowed(key)).doesNotThrowAnyException();
        var first = limiter.recordFailure(key);
        assertThat(first.remainingAttempts()).isEqualTo(2);
        assertThat(first.retryAfterSeconds()).isZero();
        var second = limiter.recordFailure(key);
        assertThat(second.remainingAttempts()).isEqualTo(1);
        assertThat(second.retryAfterSeconds()).isZero();
        assertThatCode(() -> limiter.checkAllowed(key)).doesNotThrowAnyException();

        var third = limiter.recordFailure(key);
        assertThat(third.remainingAttempts()).isZero();
        assertThat(third.retryAfterSeconds()).isEqualTo(60L);
        assertThatThrownBy(() -> limiter.checkAllowed(key))
                .isInstanceOf(TooManyRequestsException.class)
                .satisfies(ex -> {
                    TooManyRequestsException rateEx = (TooManyRequestsException) ex;
                    assertThat(rateEx.getRetryAfterSeconds()).isEqualTo(60L);
                    assertThat(rateEx.getMessage()).contains("1 minuto");
                });

        assertThat(output.getOut())
                .containsPattern("auth_login_rate_limited attempts=3 windowSeconds=60 clientHash=[0-9a-f]{12} retryAfterSeconds=60")
                .doesNotContain("127.0.0.1")
                .doesNotContain("user@universidad.edu.pe");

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
