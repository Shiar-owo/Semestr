package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.TodayActivitiesView;
import java.util.UUID;

public interface GetTodayActivitiesUseCase {

    TodayActivitiesView getTodayActivities(UUID userId, boolean includeArchivedCourses);
}
