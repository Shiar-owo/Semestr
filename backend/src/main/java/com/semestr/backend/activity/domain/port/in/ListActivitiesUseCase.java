package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityFilterQuery;
import com.semestr.backend.activity.domain.model.ActivityPageView;
import java.util.UUID;

public interface ListActivitiesUseCase {

    ActivityPageView listActivities(UUID userId, ActivityFilterQuery query);
}
