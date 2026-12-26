package com.semestr.backend.user.domain.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public record UpdateUserProfileCommand(
        UUID userId,
        FieldPatch<String> name,
        FieldPatch<String> timezone,
        FieldPatch<String> dateFormat,
        FieldPatch<String> educationLevel,
        FieldPatch<Integer> defaultReminderMinutes
) {

    public UpdateUserProfileCommand {
        Objects.requireNonNull(userId, "userId is required");
        name = name == null ? FieldPatch.absent() : name;
        timezone = timezone == null ? FieldPatch.absent() : timezone;
        dateFormat = dateFormat == null ? FieldPatch.absent() : dateFormat;
        educationLevel = educationLevel == null ? FieldPatch.absent() : educationLevel;
        defaultReminderMinutes = defaultReminderMinutes == null ? FieldPatch.absent() : defaultReminderMinutes;
    }

    public List<String> providedFieldNames() {
        List<String> fields = new ArrayList<>(5);
        if (name.provided()) {
            fields.add("name");
        }
        if (timezone.provided()) {
            fields.add("timezone");
        }
        if (dateFormat.provided()) {
            fields.add("dateFormat");
        }
        if (educationLevel.provided()) {
            fields.add("educationLevel");
        }
        if (defaultReminderMinutes.provided()) {
            fields.add("defaultReminderMinutes");
        }
        return List.copyOf(fields);
    }

    public boolean hasChanges() {
        return name.provided()
                || timezone.provided()
                || dateFormat.provided()
                || educationLevel.provided()
                || defaultReminderMinutes.provided();
    }
}
