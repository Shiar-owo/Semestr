package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityView;
import java.util.UUID;

public interface GetActivityUseCase {

    ActivityView getActivity(UUID userId, UUID activityId);
}
