package com.semestr.backend.calendar.domain.model;

import java.time.Instant;
import java.util.UUID;

public record CalendarEventItem(
        UUID id,
        String title,
        String description,
        String courseName,
        String type,
        String priority,
        Instant dueDate,
        Instant endDate,
        boolean allDay,
        boolean overdue,
        Instant updatedAt
) {
}
