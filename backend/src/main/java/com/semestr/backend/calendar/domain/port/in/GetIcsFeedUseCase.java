package com.semestr.backend.calendar.domain.port.in;

import com.semestr.backend.calendar.domain.model.IcsCalendarFeed;

public interface GetIcsFeedUseCase {

    IcsCalendarFeed getIcsFeed(String rawToken, String clientKey);
}
