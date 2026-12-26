package com.semestr.backend.shared.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import com.semestr.backend.shared.domain.UnauthorizedException;
import io.sentry.Breadcrumb;
import io.sentry.Hint;
import io.sentry.SentryEvent;
import io.sentry.protocol.Request;
import io.sentry.protocol.User;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.security.access.AccessDeniedException;

class SentryPrivacyBeforeSendCallbackTest {

    private final SentryPrivacyBeforeSendCallback callback = new SentryPrivacyBeforeSendCallback();

    @AfterEach
    void clearMdc() {
        MDC.clear();
    }

    @Test
    void dropsExpectedClientAndDomainExceptions() {
        List<Throwable> expected = List.of(
                new ResourceNotFoundException("Not found"),
                new ConflictException("Conflict"),
                new BusinessRuleViolationException("Rule violated"),
                new UnauthorizedException("Unauthorized"),
                new TooManyRequestsException("Rate limited", 30L),
                new AccessDeniedException("Forbidden"),
                new RuntimeException("Wrapper", new ResourceNotFoundException("Inner 404"))
        );

        for (Throwable ex : expected) {
            SentryEvent event = new SentryEvent(ex);
            assertThat(callback.execute(event, new Hint())).isNull();
        }
    }

    @Test
    void scrubsUserPiiHeadersBodyAndIcsTokensAndAddsMdcTags() {
        MDC.put(RequestCorrelationLoggingFilter.MDC_REQUEST_ID, "req-42");
        MDC.put(RequestCorrelationLoggingFilter.MDC_USER_ID, "11111111-1111-1111-1111-111111111111");

        SentryEvent event = new SentryEvent(new IllegalStateException("Unexpected failure"));
        User user = new User();
        user.setEmail("lucia@universidad.edu.pe");
        user.setIpAddress("203.0.113.10");
        event.setUser(user);

        Request request = new Request();
        request.setUrl("https://semestr-anmb.onrender.com/api/v1/calendar/secret-ics-token.ics?v=1");
        request.setQueryString("v=1");
        request.setData("{\"password\":\"secret\"}");
        request.setCookies("sid=abc");
        request.setHeaders(Map.of(
                "Authorization", "Bearer jwt-secret",
                "Cookie", "sid=abc",
                "Set-Cookie", "sid=xyz",
                "X-Api-Key", "key-123",
                "Accept", "text/calendar"
        ));
        event.setRequest(request);
        event.setTransaction("GET /api/v1/calendar/secret-ics-token.ics");

        Breadcrumb breadcrumb = new Breadcrumb();
        breadcrumb.setMessage("Fetching /api/v1/calendar/secret-ics-token.ics");
        breadcrumb.setData("url", "https://semestr-anmb.onrender.com/api/v1/calendar/secret-ics-token.ics");
        breadcrumb.setData("status_code", 500);
        event.addBreadcrumb(breadcrumb);

        SentryEvent sanitized = callback.execute(event, new Hint());

        assertThat(sanitized).isNotNull();
        assertThat(sanitized.getUser()).isNull();
        assertThat(sanitized.getTag("requestId")).isEqualTo("req-42");
        assertThat(sanitized.getTag("userId")).isEqualTo("11111111-1111-1111-1111-111111111111");

        assertThat(sanitized.getRequest().getUrl())
                .isEqualTo("https://semestr-anmb.onrender.com/api/v1/calendar/[REDACTED].ics?v=1");
        assertThat(sanitized.getRequest().getQueryString()).isNull();
        assertThat(sanitized.getRequest().getData()).isNull();
        assertThat(sanitized.getRequest().getCookies()).isNull();
        assertThat(sanitized.getRequest().getHeaders())
                .containsOnlyKeys("Accept")
                .containsEntry("Accept", "text/calendar");

        assertThat(sanitized.getTransaction()).isEqualTo("GET /api/v1/calendar/[REDACTED].ics");

        Breadcrumb sanitizedBreadcrumb = sanitized.getBreadcrumbs().get(0);
        assertThat(sanitizedBreadcrumb.getMessage()).isEqualTo("Fetching /api/v1/calendar/[REDACTED].ics");
        assertThat(sanitizedBreadcrumb.getData("url"))
                .isEqualTo("https://semestr-anmb.onrender.com/api/v1/calendar/[REDACTED].ics");
        assertThat(sanitizedBreadcrumb.getData("status_code")).isEqualTo(500);
    }
}
