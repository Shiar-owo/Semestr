package com.semestr.backend.shared.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LogPathSanitizerTest {

    @Test
    void sanitizesRelativeCalendarPaths() {
        assertThat(LogPathSanitizer.sanitize("/api/v1/calendar/secret-token-123.ics"))
                .isEqualTo("/api/v1/calendar/[REDACTED].ics");
        assertThat(LogPathSanitizer.sanitize("/api/v1/calendar/secret-token-123"))
                .isEqualTo("/api/v1/calendar/[REDACTED]");
        assertThat(LogPathSanitizer.sanitize("/api/v1/activities")).isEqualTo("/api/v1/activities");
        assertThat(LogPathSanitizer.sanitize(null)).isNull();
    }

    @Test
    void sanitizesFullUrlsQueryStringsAndBreadcrumbText() {
        assertThat(
                LogPathSanitizer.sanitizeUrl(
                        "https://semestr-anmb.onrender.com/api/v1/calendar/super-secret.ics?refresh=1"
                )
        ).isEqualTo("https://semestr-anmb.onrender.com/api/v1/calendar/[REDACTED].ics?refresh=1");

        assertThat(
                LogPathSanitizer.sanitizeUrl(
                        "GET /api/v1/calendar/tok_abc123.ics failed with 500"
                )
        ).isEqualTo("GET /api/v1/calendar/[REDACTED].ics failed with 500");

        assertThat(LogPathSanitizer.sanitizeUrl("/api/v1/calendar/rawtoken"))
                .isEqualTo("/api/v1/calendar/[REDACTED]");

        assertThat(LogPathSanitizer.sanitizeUrl("https://semestr-anmb.onrender.com/api/v1/courses"))
                .isEqualTo("https://semestr-anmb.onrender.com/api/v1/courses");

        assertThat(LogPathSanitizer.sanitizeUrl(null)).isNull();
    }
}
