package com.semestr.backend.shared.domain;

public class UnauthorizedException extends DomainException {

    private final Integer remainingAttempts;
    private final Long retryAfterSeconds;

    public UnauthorizedException(String message) {
        this(message, null, null);
    }

    public UnauthorizedException(String message, Integer remainingAttempts, Long retryAfterSeconds) {
        super("UNAUTHORIZED", message);
        this.remainingAttempts = remainingAttempts;
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public Integer getRemainingAttempts() {
        return remainingAttempts;
    }

    public Long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
