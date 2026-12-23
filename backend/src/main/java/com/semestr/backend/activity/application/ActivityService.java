package com.semestr.backend.activity.application;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPage;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;
import com.semestr.backend.activity.domain.port.in.CreateActivityUseCase;
import com.semestr.backend.activity.domain.port.in.DeleteActivityUseCase;
import com.semestr.backend.activity.domain.port.in.GetActivityUseCase;
import com.semestr.backend.activity.domain.port.in.ListActivitiesUseCase;
import com.semestr.backend.activity.domain.port.in.UpdateActivityUseCase;
import com.semestr.backend.activity.domain.port.out.ActivityRepository;
import com.semestr.backend.course.api.CourseOwnershipPort;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import java.time.Clock;
import java.time.Instant;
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
        DeleteActivityUseCase {

    private static final Logger log = LoggerFactory.getLogger(ActivityService.class);
    private static final String NOT_FOUND_MESSAGE = "No se encontró la actividad";
    private static final String COURSE_NOT_FOUND_MESSAGE = "No se encontró el curso asociado";
    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 100;

    private final ActivityRepository activityRepository;
    private final CourseOwnershipPort courseOwnershipPort;
    private final Clock clock;

    public ActivityService(
            ActivityRepository activityRepository,
            CourseOwnershipPort courseOwnershipPort,
            Clock clock
    ) {
        this.activityRepository = activityRepository;
        this.courseOwnershipPort = courseOwnershipPort;
        this.clock = clock;
    }

    @Override
    @Transactional
    public Activity createActivity(CreateActivityCommand command) {
        UUID activityId = command.id() != null ? command.id() : UUID.randomUUID();
        if (command.id() != null && activityRepository.existsById(activityId)) {
            throw new ConflictException("Ya existe una actividad con el identificador proporcionado");
        }

        validateCourseOwnership(command.courseId(), command.userId());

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
                Instant.now(clock)
        );
        Activity saved = activityRepository.save(activity);
        log.info(
                "activity_create_success userId={} activityId={} type={} priority={} hasCourse={}",
                saved.userId(),
                saved.id(),
                saved.type(),
                saved.priority(),
                saved.courseId() != null
        );
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public Activity getActivity(UUID userId, UUID activityId) {
        return findOwnedActivityOrThrow(userId, activityId);
    }

    @Override
    @Transactional(readOnly = true)
    public ActivityPage listActivities(UUID userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
        return activityRepository.findAllActiveByUserId(userId, safePage, safeSize);
    }

    @Override
    @Transactional
    public Activity updateActivity(UpdateActivityCommand command) {
        Activity current = findOwnedActivityOrThrow(command.userId(), command.activityId());
        if (!command.hasChanges()) {
            return current;
        }

        if (command.courseId().provided() && command.courseId().value() != null) {
            validateCourseOwnership(command.courseId().value(), command.userId());
        }

        Activity updated = current.update(command, Instant.now(clock));
        Activity saved = activityRepository.save(updated);
        log.info(
                "activity_update_success userId={} activityId={} changedFields={} status={}",
                saved.userId(),
                saved.id(),
                command.providedFieldNames(),
                saved.status()
        );
        return saved;
    }

    @Override
    @Transactional
    public void deleteActivity(UUID userId, UUID activityId) {
        Activity current = findOwnedActivityOrThrow(userId, activityId);
        Instant now = Instant.now(clock);
        activityRepository.save(current.softDelete(now));
        log.info("activity_delete_success userId={} activityId={}", userId, activityId);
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
}
