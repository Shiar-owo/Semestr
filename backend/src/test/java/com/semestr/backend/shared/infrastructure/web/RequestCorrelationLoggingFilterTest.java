package com.semestr.backend.shared.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.FilterChain;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RequestCorrelationLoggingFilterTest {

    private final RequestCorrelationLoggingFilter filter = new RequestCorrelationLoggingFilter();

    @AfterEach
    void clearMdc() {
        MDC.clear();
    }

    @Test
    void generatesRequestIdPropagatesHeaderAndCleansUpMdc() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/courses");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> mdcInsideChain = new AtomicReference<>();

        FilterChain chain = (req, res) -> {
            mdcInsideChain.set(MDC.get(RequestCorrelationLoggingFilter.MDC_REQUEST_ID));
            ((MockHttpServletResponse) res).setStatus(200);
        };

        filter.doFilter(request, response, chain);

        String responseId = response.getHeader(RequestCorrelationLoggingFilter.REQUEST_ID_HEADER);
        assertThat(responseId).isNotBlank();
        assertThat(mdcInsideChain.get()).isEqualTo(responseId);
        assertThat(MDC.get(RequestCorrelationLoggingFilter.MDC_REQUEST_ID)).isNull();
        assertThat(MDC.get(RequestCorrelationLoggingFilter.MDC_USER_ID)).isNull();
    }

    @Test
    void preservesValidClientRequestId() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        request.addHeader(RequestCorrelationLoggingFilter.REQUEST_ID_HEADER, "web-trace_123.45");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> ((MockHttpServletResponse) res).setStatus(401));

        assertThat(response.getHeader(RequestCorrelationLoggingFilter.REQUEST_ID_HEADER))
                .isEqualTo("web-trace_123.45");
        assertThat(MDC.get(RequestCorrelationLoggingFilter.MDC_REQUEST_ID)).isNull();
    }

    @Test
    void replacesUnsafeRequestIdToPreventLogInjection() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/activities");
        request.addHeader(RequestCorrelationLoggingFilter.REQUEST_ID_HEADER, "bad\r\nid with spaces");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> ((MockHttpServletResponse) res).setStatus(500));

        String responseId = response.getHeader(RequestCorrelationLoggingFilter.REQUEST_ID_HEADER);
        assertThat(responseId).isNotBlank().isNotEqualTo("bad\r\nid with spaces");
        assertThat(MDC.get(RequestCorrelationLoggingFilter.MDC_REQUEST_ID)).isNull();
    }

    @Test
    void handlesHealthEndpointWithoutLeakingMdc() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/actuator/health");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> ((MockHttpServletResponse) res).setStatus(200));

        assertThat(response.getHeader(RequestCorrelationLoggingFilter.REQUEST_ID_HEADER)).isNotBlank();
        assertThat(MDC.get(RequestCorrelationLoggingFilter.MDC_REQUEST_ID)).isNull();
    }

    @Test
    void sanitizesCalendarIcsTokenPathsWithoutAlteringOtherPaths() {
        assertThat(LogPathSanitizer.sanitize("/api/v1/calendar/super-secret-token-123.ics"))
                .isEqualTo("/api/v1/calendar/[REDACTED].ics");
        assertThat(LogPathSanitizer.sanitize("/api/v1/calendar/super-secret-token-123"))
                .isEqualTo("/api/v1/calendar/[REDACTED]");
        assertThat(LogPathSanitizer.sanitize("/api/v1/activities")).isEqualTo("/api/v1/activities");
        assertThat(LogPathSanitizer.sanitize("/api/v1/users/me/calendar-token"))
                .isEqualTo("/api/v1/users/me/calendar-token");
        assertThat(LogPathSanitizer.sanitize(null)).isNull();
    }
}
