package com.semestr.backend.auth.domain.port.out;

public interface LoginRateLimiter {

    void checkAllowed(String key);

    void recordFailure(String key);

    void reset(String key);
}
