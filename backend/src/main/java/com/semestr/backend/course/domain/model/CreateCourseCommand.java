package com.semestr.backend.course.domain.model;

import java.util.Objects;
import java.util.UUID;

public record CreateCourseCommand(
        UUID id,
        UUID userId,
        String name,
        String code,
        String professor,
        String period,
        String description,
        String color
) {

    public CreateCourseCommand {
        Objects.requireNonNull(userId, "userId is required");
    }
}
