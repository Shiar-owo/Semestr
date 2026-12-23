package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityView;
import java.util.UUID;

public interface CompleteActivityUseCase {

    ActivityView completeActivity(UUID userId, UUID activityId);
}
