package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityPageView;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import java.util.UUID;

public interface ListActivitiesUseCase {

    ActivityPageView listActivities(UUID userId, ActivityStatus status, int page, int size);
}
