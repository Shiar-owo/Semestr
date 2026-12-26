package com.semestr.backend.calendar.domain.port.out;

public interface CalendarFeedRateLimiter {

    void checkAndConsume(String clientKey);
}
