package com.semestr.backend.course.domain.port.out;

import com.semestr.backend.course.domain.model.Course;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CourseRepository {

    List<Course> findAllActiveByUserId(UUID userId);

    List<Course> findAllActiveByUserIdAndArchived(UUID userId, boolean archived);

    Optional<Course> findActiveByIdAndUserId(UUID courseId, UUID userId);

    boolean existsById(UUID courseId);

    Course save(Course course);
}
