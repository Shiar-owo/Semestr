package com.semestr.backend.activity.domain.model;

import java.util.List;

public record ActivityPageView(
        List<ActivityView> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}
