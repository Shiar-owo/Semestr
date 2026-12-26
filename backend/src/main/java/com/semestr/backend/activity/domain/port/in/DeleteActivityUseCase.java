package com.semestr.backend.activity.domain.port.in;

import java.util.UUID;

public interface DeleteActivityUseCase {

    void deleteActivity(UUID userId, UUID activityId);
}
