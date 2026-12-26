package com.semestr.backend.user.api;

import java.util.Optional;

public interface CalendarTokenLookupPort {

    Optional<CalendarUserView> findActiveByCalendarTokenHash(String tokenHash);
}
