package com.semestr.backend.activity.domain.model;

public record ActivityTodaySummary(
        long pendingCount,
        long todayCount,
        long overdueCount,
        long completedThisWeekCount
) {
}
