package com.semestr.backend.course.infrastructure.config;

import com.semestr.backend.course.api.CourseActivityPresencePort;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class CourseModuleConfig {

    @Bean
    @ConditionalOnMissingBean(CourseActivityPresencePort.class)
    CourseActivityPresencePort noOpCourseActivityPresencePort() {
        return (userId, courseId) -> 0L;
    }
}
