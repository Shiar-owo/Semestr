package com.semestr.backend.activity.infrastructure.config;

import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import com.semestr.backend.activity.infrastructure.adapter.out.persistence.NoOpCourseActivityCascadeAdapter;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class ActivityModuleConfig {

    @Bean
    @ConditionalOnMissingBean(CourseActivityCascadePort.class)
    CourseActivityCascadePort noOpCourseActivityCascadePort() {
        return new NoOpCourseActivityCascadeAdapter();
    }
}
