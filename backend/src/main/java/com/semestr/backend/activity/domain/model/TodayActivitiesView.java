package com.semestr.backend.activity.domain.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record TodayActivitiesView(
        String timezone,
        LocalDate date,
        Instant weekStart,
        Instant weekEnd,
        ActivityTodaySummary summary,
        List<ActivityView> overdue,
        List<ActivityView> today
) {
}
