package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityView;
import java.util.UUID;

public interface ReopenActivityUseCase {

    ActivityView reopenActivity(UUID userId, UUID activityId);
}
