package com.semestr.backend.activity.domain.model;

import com.semestr.backend.shared.domain.FieldPatch;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public record UpdateActivityCommand(
        UUID activityId,
        UUID userId,
        FieldPatch<UUID> courseId,
        FieldPatch<String> title,
        FieldPatch<String> description,
        FieldPatch<ActivityType> type,
        FieldPatch<Instant> dueDate,
        FieldPatch<Instant> endDate,
        FieldPatch<Boolean> allDay,
        FieldPatch<ActivityPriority> priority,
        FieldPatch<Integer> remindBeforeMinutes
) {

    public boolean hasChanges() {
        return courseId.provided()
                || title.provided()
                || description.provided()
                || type.provided()
                || dueDate.provided()
                || endDate.provided()
                || allDay.provided()
                || priority.provided()
                || remindBeforeMinutes.provided();
    }

    public List<String> providedFieldNames() {
        List<String> fields = new ArrayList<>();
        if (courseId.provided()) {
            fields.add("courseId");
        }
        if (title.provided()) {
            fields.add("title");
        }
        if (description.provided()) {
            fields.add("description");
        }
        if (type.provided()) {
            fields.add("type");
        }
        if (dueDate.provided()) {
            fields.add("dueDate");
        }
        if (endDate.provided()) {
            fields.add("endDate");
        }
        if (allDay.provided()) {
            fields.add("allDay");
        }
        if (priority.provided()) {
            fields.add("priority");
        }
        if (remindBeforeMinutes.provided()) {
            fields.add("remindBeforeMinutes");
        }
        return fields;
    }
}
