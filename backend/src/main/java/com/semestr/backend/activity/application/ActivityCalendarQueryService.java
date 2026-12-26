package com.semestr.backend.activity.application;

import com.semestr.backend.activity.api.CalendarActivitiesPort;
import com.semestr.backend.activity.api.CalendarActivityView;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityCalendarQueryService implements CalendarActivitiesPort {

    private final ActivityRepository activityRepository;

    public ActivityCalendarQueryService(ActivityRepository activityRepository) {
        this.activityRepository = activityRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CalendarActivityView> findAllPendingForCalendar(UUID userId) {
        return activityRepository.findAllActivePendingByUserId(userId).stream()
                .map(activity -> new CalendarActivityView(
                        activity.id(),
                        activity.courseId(),
                        activity.title(),
                        activity.description(),
                        activity.type().name(),
                        activity.dueDate(),
                        activity.endDate(),
                        activity.allDay(),
                        activity.priority().name(),
                        activity.createdAt(),
                        activity.updatedAt()
                ))
                .toList();
    }
}
