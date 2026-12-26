package com.semestr.backend.activity.domain.model;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record TodayQueryWindow(
        Instant now,
        Instant startOfTodayUtc,
        Instant startOfTomorrowUtc,
        Instant weekStartUtc,
        Instant weekEndExclusiveUtc,
        Set<UUID> excludedCourseIds
) {
}
