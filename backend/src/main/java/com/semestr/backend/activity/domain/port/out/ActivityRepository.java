package com.semestr.backend.activity.domain.port.out;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import java.util.Optional;
import java.util.UUID;

public interface ActivityRepository {

    Activity save(Activity activity);

    boolean existsById(UUID activityId);

    Optional<Activity> findActiveByIdAndUserId(UUID activityId, UUID userId);

    ActivityPage findAllActiveByUserId(UUID userId, ActivityStatus status, int page, int size);
}
