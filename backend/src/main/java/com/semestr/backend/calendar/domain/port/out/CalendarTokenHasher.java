package com.semestr.backend.calendar.domain.port.out;

public interface CalendarTokenHasher {

    String hash(String rawToken);
}
