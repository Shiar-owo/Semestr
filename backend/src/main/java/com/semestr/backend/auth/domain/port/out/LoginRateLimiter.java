package com.semestr.backend.auth.domain.port.out;

import com.semestr.backend.auth.domain.model.LoginRateLimitStatus;

public interface LoginRateLimiter {

    void checkAllowed(String key);

    LoginRateLimitStatus recordFailure(String key);

    void reset(String key);
}
