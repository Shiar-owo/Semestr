package com.semestr.backend.course.api;

import java.util.Map;
import java.util.UUID;

public interface CourseSummaryPort {

    Map<UUID, CourseSummaryView> findActiveCourseSummariesByUserId(UUID userId);
}
