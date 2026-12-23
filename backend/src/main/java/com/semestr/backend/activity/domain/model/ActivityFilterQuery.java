package com.semestr.backend.activity.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import java.time.Instant;
import java.util.UUID;

public record ActivityFilterQuery(
        ActivityStatus status,
        Boolean overdue,
        UUID courseId,
        ActivityType type,
        ActivityPriority priority,
        Instant from,
        Instant to,
        String q,
        Boolean includeArchivedCourses,
        int page,
        int size,
        String sort
) {

    public void validate() {
        if (from != null && to != null && to.isBefore(from)) {
            throw new BusinessRuleViolationException(
                    "El parámetro 'to' debe ser igual o posterior a 'from'"
            );
        }
    }
}
