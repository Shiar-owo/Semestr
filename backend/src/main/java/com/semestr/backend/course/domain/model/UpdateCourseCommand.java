package com.semestr.backend.course.domain.model;

import com.semestr.backend.shared.domain.FieldPatch;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public record UpdateCourseCommand(
        UUID courseId,
        UUID userId,
        FieldPatch<String> name,
        FieldPatch<String> code,
        FieldPatch<String> professor,
        FieldPatch<String> period,
        FieldPatch<String> description,
        FieldPatch<String> color,
        FieldPatch<Boolean> archived
) {

    public UpdateCourseCommand {
        Objects.requireNonNull(courseId, "courseId is required");
        Objects.requireNonNull(userId, "userId is required");
        name = name == null ? FieldPatch.absent() : name;
        code = code == null ? FieldPatch.absent() : code;
        professor = professor == null ? FieldPatch.absent() : professor;
        period = period == null ? FieldPatch.absent() : period;
        description = description == null ? FieldPatch.absent() : description;
        color = color == null ? FieldPatch.absent() : color;
        archived = archived == null ? FieldPatch.absent() : archived;
    }

    public List<String> providedFieldNames() {
        List<String> fields = new ArrayList<>(7);
        if (name.provided()) {
            fields.add("name");
        }
        if (code.provided()) {
            fields.add("code");
        }
        if (professor.provided()) {
            fields.add("professor");
        }
        if (period.provided()) {
            fields.add("period");
        }
        if (description.provided()) {
            fields.add("description");
        }
        if (color.provided()) {
            fields.add("color");
        }
        if (archived.provided()) {
            fields.add("archived");
        }
        return List.copyOf(fields);
    }

    public boolean hasChanges() {
        return name.provided()
                || code.provided()
                || professor.provided()
                || period.provided()
                || description.provided()
                || color.provided()
                || archived.provided();
    }
}
