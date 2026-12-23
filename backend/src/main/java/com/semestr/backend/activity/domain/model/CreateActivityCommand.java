package com.semestr.backend.activity.domain.model;

import java.time.Instant;
import java.util.UUID;

public record CreateActivityCommand(
        UUID id,
        UUID userId,
        UUID courseId,
        String title,
        String description,
        ActivityType type,
        Instant dueDate,
        Instant endDate,
        Boolean allDay,
        ActivityPriority priority,
        Integer remindBeforeMinutes
) {
}
