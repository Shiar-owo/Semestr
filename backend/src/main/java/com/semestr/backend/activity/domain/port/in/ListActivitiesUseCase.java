package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityPage;
import java.util.UUID;

public interface ListActivitiesUseCase {

    ActivityPage listActivities(UUID userId, int page, int size);
}
