package com.semestr.backend.course.application;

import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.CreateCourseCommand;
import com.semestr.backend.course.domain.model.UpdateCourseCommand;
import com.semestr.backend.course.domain.port.in.CreateCourseUseCase;
import com.semestr.backend.course.domain.port.in.DeleteCourseUseCase;
import com.semestr.backend.course.domain.port.in.GetCourseUseCase;
import com.semestr.backend.course.domain.port.in.ListCoursesUseCase;
import com.semestr.backend.course.domain.port.in.UpdateCourseUseCase;
import com.semestr.backend.course.domain.port.out.CourseRepository;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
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
        DeleteCourseUseCase {

    private static final Logger log = LoggerFactory.getLogger(CourseService.class);
    private static final String NOT_FOUND_MESSAGE = "No se encontró el curso";

    private final CourseRepository courseRepository;
    private final Clock clock;

    public CourseService(CourseRepository courseRepository, Clock clock) {
        this.courseRepository = courseRepository;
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
    public List<Course> listCourses(UUID userId) {
        return courseRepository.findAllActiveByUserId(userId);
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
                "course_update_success userId={} courseId={} changedFields={}",
                saved.userId(),
                saved.id(),
                command.providedFieldNames()
        );
        return saved;
    }

    @Override
    @Transactional
    public void deleteCourse(UUID userId, UUID courseId) {
        Course current = findOwnedCourseOrThrow(userId, courseId);
        courseRepository.save(current.softDelete(Instant.now(clock)));
        log.info("course_delete_success userId={} courseId={}", userId, courseId);
    }

    private Course findOwnedCourseOrThrow(UUID userId, UUID courseId) {
        return courseRepository.findActiveByIdAndUserId(courseId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(NOT_FOUND_MESSAGE));
    }
}
