package com.semestr.backend.course.application;

import com.semestr.backend.course.api.CourseActivityDeletionAction;
import com.semestr.backend.course.api.CourseActivityPresencePort;
import com.semestr.backend.course.api.CourseDeletedEvent;
import com.semestr.backend.course.api.CourseOwnershipPort;
import com.semestr.backend.course.api.CourseSummaryPort;
import com.semestr.backend.course.api.CourseSummaryView;
import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.CreateCourseCommand;
import com.semestr.backend.course.domain.model.UpdateCourseCommand;
import com.semestr.backend.course.domain.port.in.CreateCourseUseCase;
import com.semestr.backend.course.domain.port.in.DeleteCourseUseCase;
import com.semestr.backend.course.domain.port.in.GetCourseUseCase;
import com.semestr.backend.course.domain.port.in.ListCoursesUseCase;
import com.semestr.backend.course.domain.port.in.UpdateCourseUseCase;
import com.semestr.backend.course.domain.port.out.CourseEventPublisher;
import com.semestr.backend.course.domain.port.out.CourseRepository;
import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CourseService implements
        CreateCourseUseCase,
        ListCoursesUseCase,
        GetCourseUseCase,
        UpdateCourseUseCase,
        DeleteCourseUseCase,
        CourseOwnershipPort,
        CourseSummaryPort {

    private static final Logger log = LoggerFactory.getLogger(CourseService.class);
    private static final String NOT_FOUND_MESSAGE = "No se encontró el curso";

    private final CourseRepository courseRepository;
    private final CourseActivityPresencePort activityPresencePort;
    private final CourseEventPublisher courseEventPublisher;
    private final Clock clock;

    public CourseService(
            CourseRepository courseRepository,
            CourseActivityPresencePort activityPresencePort,
            CourseEventPublisher courseEventPublisher,
            Clock clock
    ) {
        this.courseRepository = courseRepository;
        this.activityPresencePort = activityPresencePort;
        this.courseEventPublisher = courseEventPublisher;
        this.clock = clock;
    }

    @Override
    @Transactional
    public Course createCourse(CreateCourseCommand command) {
        UUID courseId = command.id() != null ? command.id() : UUID.randomUUID();
        if (command.id() != null && courseRepository.existsById(courseId)) {
            throw new ConflictException("Ya existe un curso con el identificador proporcionado");
        }

        Course course = Course.create(
                courseId,
                command.userId(),
                command.name(),
                command.code(),
                command.professor(),
                command.period(),
                command.description(),
                command.color(),
                Instant.now(clock)
        );
        Course saved = courseRepository.save(course);
        log.info(
                "course_create_success userId={} courseId={} hasCode={} hasPeriod={}",
                saved.userId(),
                saved.id(),
                saved.code() != null,
                saved.period() != null
        );
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Course> listCourses(UUID userId, Boolean archived) {
        if (archived == null) {
            return courseRepository.findAllActiveByUserId(userId);
        }
        return courseRepository.findAllActiveByUserIdAndArchived(userId, archived);
    }

    @Override
    @Transactional(readOnly = true)
    public Course getCourse(UUID userId, UUID courseId) {
        return findOwnedCourseOrThrow(userId, courseId);
    }

    @Override
    @Transactional
    public Course updateCourse(UpdateCourseCommand command) {
        Course current = findOwnedCourseOrThrow(command.userId(), command.courseId());
        if (!command.hasChanges()) {
            return current;
        }

        Course updated = current.update(command, Instant.now(clock));
        Course saved = courseRepository.save(updated);
        log.info(
                "course_update_success userId={} courseId={} changedFields={} archived={}",
                saved.userId(),
                saved.id(),
                command.providedFieldNames(),
                saved.archived()
        );
        return saved;
    }

    @Override
    @Transactional
    public void deleteCourse(UUID userId, UUID courseId, CourseActivityDeletionAction activityAction) {
        Course current = findOwnedCourseOrThrow(userId, courseId);
        long activeActivities = activityPresencePort.countActiveActivitiesByCourseId(userId, courseId);
        if (activeActivities > 0 && activityAction == null) {
            throw new BusinessRuleViolationException(
                    "Este curso tiene actividades asociadas. Indica si deseas eliminarlas (DELETE) o dejarlas sin curso (UNLINK)"
            );
        }

        CourseActivityDeletionAction effectiveAction = activityAction != null
                ? activityAction
                : CourseActivityDeletionAction.UNLINK;
        Instant now = Instant.now(clock);
        courseRepository.save(current.softDelete(now));
        courseEventPublisher.publishCourseDeleted(
                new CourseDeletedEvent(courseId, userId, effectiveAction, now)
        );
        log.info(
                "course_delete_success userId={} courseId={} activityAction={} activeActivities={}",
                userId,
                courseId,
                effectiveAction,
                activeActivities
        );
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsActiveByIdAndUserId(UUID courseId, UUID userId) {
        return courseRepository.findActiveByIdAndUserId(courseId, userId).isPresent();
    }

    @Override
    @Transactional(readOnly = true)
    public Set<UUID> findArchivedCourseIdsByUserId(UUID userId) {
        return courseRepository.findAllActiveByUserIdAndArchived(userId, true).stream()
                .map(Course::id)
                .collect(Collectors.toSet());
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, CourseSummaryView> findActiveCourseSummariesByUserId(UUID userId) {
        return courseRepository.findAllActiveByUserId(userId).stream()
                .map(course -> new CourseSummaryView(course.id(), course.name(), course.color(), course.archived()))
                .collect(Collectors.toMap(CourseSummaryView::id, Function.identity()));
    }

    private Course findOwnedCourseOrThrow(UUID userId, UUID courseId) {
        return courseRepository.findActiveByIdAndUserId(courseId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(NOT_FOUND_MESSAGE));
    }
}
