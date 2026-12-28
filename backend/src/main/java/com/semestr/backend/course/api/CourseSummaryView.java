package com.semestr.backend.course.api;

import java.util.UUID;

public record CourseSummaryView(
        UUID id,
        String name,
        String color,
        boolean archived
) {
}
