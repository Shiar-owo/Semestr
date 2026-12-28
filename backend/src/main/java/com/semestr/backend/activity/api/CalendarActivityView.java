package com.semestr.backend.activity.api;

import java.time.Instant;
import java.util.UUID;

public record CalendarActivityView(
        UUID id,
        UUID courseId,
        String title,
        String description,
        String type,
        Instant dueDate,
        Instant endDate,
        boolean allDay,
        String priority,
        Instant createdAt,
        Instant updatedAt
) {
}
