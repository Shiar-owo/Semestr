package com.semestr.backend.activity.domain.model;

public record ActivityView(
        Activity activity,
        boolean overdue
) {
}
