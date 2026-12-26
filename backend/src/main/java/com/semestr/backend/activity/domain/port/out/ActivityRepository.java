package com.semestr.backend.activity.domain.port.out;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.ActivitySearchCriteria;
import com.semestr.backend.activity.domain.model.TodayQueryWindow;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface ActivityRepository {

    Activity save(Activity activity);

    boolean existsById(UUID activityId);

    Optional<Activity> findActiveByIdAndUserId(UUID activityId, UUID userId);

    ActivityPage findAllActiveByCriteria(UUID userId, ActivitySearchCriteria criteria);

    List<Activity> findActiveOverdue(UUID userId, TodayQueryWindow window);

    List<Activity> findActiveDueTodayNotOverdue(UUID userId, TodayQueryWindow window);

    List<Activity> findAllActivePendingByUserId(UUID userId);

    long countActivePending(UUID userId, Set<UUID> excludedCourseIds);

    long countCompletedInRange(
            UUID userId,
            Instant fromInclusive,
            Instant toExclusive,
            Set<UUID> excludedCourseIds
    );
}
