package com.semestr.backend.course.domain.port.in;

import com.semestr.backend.course.api.CourseActivityDeletionAction;
import java.util.UUID;

public interface DeleteCourseUseCase {

    void deleteCourse(UUID userId, UUID courseId, CourseActivityDeletionAction activityAction);
}
