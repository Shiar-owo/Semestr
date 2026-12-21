package com.semestr.backend.shared.infrastructure.web;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;

@Configuration
public class WebObservabilityConfig {

    @Bean
    FilterRegistrationBean<RequestCorrelationLoggingFilter> requestCorrelationLoggingFilter() {
        FilterRegistrationBean<RequestCorrelationLoggingFilter> registration =
                new FilterRegistrationBean<>(new RequestCorrelationLoggingFilter());
        registration.setOrder(Ordered.HIGHEST_PRECEDENCE + 10);
        return registration;
    }
}
