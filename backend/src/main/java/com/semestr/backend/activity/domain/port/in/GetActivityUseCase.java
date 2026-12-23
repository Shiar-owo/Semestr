package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.Activity;
import java.util.UUID;

public interface GetActivityUseCase {

    Activity getActivity(UUID userId, UUID activityId);
}
