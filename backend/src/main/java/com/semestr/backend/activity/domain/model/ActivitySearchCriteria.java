package com.semestr.backend.activity.domain.model;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record ActivitySearchCriteria(
        ActivityStatus status,
        Boolean overdue,
        UUID courseId,
        ActivityType type,
        ActivityPriority priority,
        Instant from,
        Instant to,
        String queryText,
        Set<UUID> excludedCourseIds,
        Instant now,
        Instant startOfTodayUtc,
        int page,
        int size,
        String sortField,
        boolean sortAscending
) {
}
