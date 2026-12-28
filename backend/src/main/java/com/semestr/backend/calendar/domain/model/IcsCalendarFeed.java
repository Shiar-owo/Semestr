package com.semestr.backend.calendar.domain.model;

public record IcsCalendarFeed(
        String content,
        int eventCount
) {
}
