package com.semestr.backend.activity.application;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.ActivityPageView;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import com.semestr.backend.activity.domain.model.ActivityView;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;
import com.semestr.backend.activity.domain.port.in.CompleteActivityUseCase;
import com.semestr.backend.activity.domain.port.in.CreateActivityUseCase;
import com.semestr.backend.activity.domain.port.in.DeleteActivityUseCase;
import com.semestr.backend.activity.domain.port.in.GetActivityUseCase;
import com.semestr.backend.activity.domain.port.in.ListActivitiesUseCase;
import com.semestr.backend.activity.domain.port.in.ReopenActivityUseCase;
import com.semestr.backend.activity.domain.port.in.UpdateActivityUseCase;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import com.semestr.backend.course.api.CourseOwnershipPort;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.api.UserAccountPort;
import com.semestr.backend.user.api.UserCredentialsView;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityService implements
        CreateActivityUseCase,
        GetActivityUseCase,
        ListActivitiesUseCase,
        UpdateActivityUseCase,
        DeleteActivityUseCase,
        CompleteActivityUseCase,
        ReopenActivityUseCase {

    private static final Logger log = LoggerFactory.getLogger(ActivityService.class);
    private static final String NOT_FOUND_MESSAGE = "No se encontró la actividad";
    private static final String COURSE_NOT_FOUND_MESSAGE = "No se encontró el curso asociado";
    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 100;

    private final ActivityRepository activityRepository;
    private final CourseOwnershipPort courseOwnershipPort;
    private final UserAccountPort userAccountPort;
    private final Clock clock;

    public ActivityService(
            ActivityRepository activityRepository,
            CourseOwnershipPort courseOwnershipPort,
            UserAccountPort userAccountPort,
            Clock clock
    ) {
        this.activityRepository = activityRepository;
        this.courseOwnershipPort = courseOwnershipPort;
        this.userAccountPort = userAccountPort;
        this.clock = clock;
    }

    @Override
    @Transactional
    public ActivityView createActivity(CreateActivityCommand command) {
        UUID activityId = command.id() != null ? command.id() : UUID.randomUUID();
        if (command.id() != null && activityRepository.existsById(activityId)) {
            throw new ConflictException("Ya existe una actividad con el identificador proporcionado");
        }

        validateCourseOwnership(command.courseId(), command.userId());

        Instant now = Instant.now(clock);
        Activity activity = Activity.create(
                activityId,
                command.userId(),
                command.courseId(),
                command.title(),
                command.description(),
                command.type(),
                command.dueDate(),
                command.endDate(),
                command.allDay(),
                command.priority(),
                command.remindBeforeMinutes(),
                now
        );
        Activity saved = activityRepository.save(activity);
        log.info(
                "activity_create_success userId={} activityId={} type={} priority={} hasCourse={} allDay={} hasEndDate={}",
                saved.userId(),
                saved.id(),
                saved.type(),
                saved.priority(),
                saved.courseId() != null,
                saved.allDay(),
                saved.endDate() != null
        );
        return toView(saved, now, resolveUserZone(command.userId()));
    }

    @Override
    @Transactional(readOnly = true)
    public ActivityView getActivity(UUID userId, UUID activityId) {
        Activity activity = findOwnedActivityOrThrow(userId, activityId);
        return toView(activity, Instant.now(clock), resolveUserZone(userId));
    }

    @Override
    @Transactional(readOnly = true)
    public ActivityPageView listActivities(UUID userId, ActivityStatus status, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
        ActivityPage result = activityRepository.findAllActiveByUserId(userId, status, safePage, safeSize);
        Instant now = Instant.now(clock);
        ZoneId userZone = resolveUserZone(userId);
        List<ActivityView> views = result.content().stream()
                .map(activity -> toView(activity, now, userZone))
                .toList();
        return new ActivityPageView(
                views,
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @Override
    @Transactional
    public ActivityView updateActivity(UpdateActivityCommand command) {
        Activity current = findOwnedActivityOrThrow(command.userId(), command.activityId());
        Instant now = Instant.now(clock);
        if (!command.hasChanges()) {
            return toView(current, now, resolveUserZone(command.userId()));
        }

        if (command.courseId().provided() && command.courseId().value() != null) {
            validateCourseOwnership(command.courseId().value(), command.userId());
        }

        Activity updated = current.update(command, now);
        Activity saved = activityRepository.save(updated);
        log.info(
                "activity_update_success userId={} activityId={} changedFields={} status={} allDay={}",
                saved.userId(),
                saved.id(),
                command.providedFieldNames(),
                saved.status(),
                saved.allDay()
        );
        return toView(saved, now, resolveUserZone(command.userId()));
    }

    @Override
    @Transactional
    public void deleteActivity(UUID userId, UUID activityId) {
        Activity current = findOwnedActivityOrThrow(userId, activityId);
        Instant now = Instant.now(clock);
        activityRepository.save(current.softDelete(now));
        log.info("activity_delete_success userId={} activityId={}", userId, activityId);
    }

    @Override
    @Transactional
    public ActivityView completeActivity(UUID userId, UUID activityId) {
        Activity current = findOwnedActivityOrThrow(userId, activityId);
        Instant now = Instant.now(clock);
        ZoneId userZone = resolveUserZone(userId);
        if (current.status() == ActivityStatus.COMPLETADA && current.completedAt() != null) {
            return toView(current, now, userZone);
        }
        Activity saved = activityRepository.save(current.complete(now));
        log.info("activity_complete_success userId={} activityId={}", userId, activityId);
        return toView(saved, now, userZone);
    }

    @Override
    @Transactional
    public ActivityView reopenActivity(UUID userId, UUID activityId) {
        Activity current = findOwnedActivityOrThrow(userId, activityId);
        Instant now = Instant.now(clock);
        ZoneId userZone = resolveUserZone(userId);
        if (current.status() == ActivityStatus.PENDIENTE && current.completedAt() == null) {
            return toView(current, now, userZone);
        }
        Activity saved = activityRepository.save(current.reopen(now));
        ActivityView view = toView(saved, now, userZone);
        log.info("activity_reopen_success userId={} activityId={} overdue={}", userId, activityId, view.overdue());
        return view;
    }

    private Activity findOwnedActivityOrThrow(UUID userId, UUID activityId) {
        return activityRepository.findActiveByIdAndUserId(activityId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(NOT_FOUND_MESSAGE));
    }

    private void validateCourseOwnership(UUID courseId, UUID userId) {
        if (courseId == null) {
            return;
        }
        if (!courseOwnershipPort.existsActiveByIdAndUserId(courseId, userId)) {
            throw new ResourceNotFoundException(COURSE_NOT_FOUND_MESSAGE);
        }
    }

    private ZoneId resolveUserZone(UUID userId) {
        return userAccountPort.findActiveById(userId)
                .map(UserCredentialsView::timezone)
                .map(Activity::resolveZone)
                .orElse(Activity.DEFAULT_TIMEZONE);
    }

    private static ActivityView toView(Activity activity, Instant now, ZoneId userZone) {
        return new ActivityView(activity, activity.isOverdue(now, userZone));
    }
}
