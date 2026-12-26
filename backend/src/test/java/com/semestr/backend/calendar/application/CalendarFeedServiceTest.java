package com.semestr.backend.calendar.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.semestr.backend.activity.api.CalendarActivitiesPort;
import com.semestr.backend.activity.api.CalendarActivityView;
import com.semestr.backend.calendar.domain.model.IcsCalendarFeed;
import com.semestr.backend.calendar.domain.port.out.CalendarFeedRateLimiter;
import com.semestr.backend.calendar.domain.port.out.CalendarTokenHasher;
import com.semestr.backend.course.api.CourseSummaryPort;
import com.semestr.backend.course.api.CourseSummaryView;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import com.semestr.backend.user.api.CalendarTokenLookupPort;
import com.semestr.backend.user.api.CalendarUserView;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CalendarFeedServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-26T20:00:00Z");
    private static final String VALID_TOKEN = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcde";
    private static final String HASH = "f".repeat(64);

    private CalendarFeedRateLimiter rateLimiter;
    private CalendarTokenHasher tokenHasher;
    private CalendarTokenLookupPort tokenLookupPort;
    private CalendarActivitiesPort calendarActivitiesPort;
    private CourseSummaryPort courseSummaryPort;
    private CalendarFeedService service;

    @BeforeEach
    void setUp() {
        rateLimiter = mock(CalendarFeedRateLimiter.class);
        tokenHasher = mock(CalendarTokenHasher.class);
        tokenLookupPort = mock(CalendarTokenLookupPort.class);
        calendarActivitiesPort = mock(CalendarActivitiesPort.class);
        courseSummaryPort = mock(CourseSummaryPort.class);
        service = new CalendarFeedService(
                rateLimiter,
                tokenHasher,
                tokenLookupPort,
                calendarActivitiesPort,
                courseSummaryPort,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    @Test
    void returnsIcsFeedIncludingArchivedCoursePendingActivity() {
        UUID userId = UUID.randomUUID();
        UUID archivedCourseId = UUID.randomUUID();

        when(tokenHasher.hash(VALID_TOKEN)).thenReturn(HASH);
        when(tokenLookupPort.findActiveByCalendarTokenHash(HASH))
                .thenReturn(Optional.of(new CalendarUserView(userId, "America/Lima")));
        when(calendarActivitiesPort.findAllPendingForCalendar(userId)).thenReturn(List.of(
                new CalendarActivityView(
                        UUID.randomUUID(),
                        archivedCourseId,
                        "Tarea pendiente curso archivado",
                        "Descripción",
                        "TAREA",
                        NOW.plusSeconds(3600),
                        null,
                        false,
                        "MEDIA",
                        NOW.minusSeconds(600),
                        NOW
                )
        ));
        when(courseSummaryPort.findActiveCourseSummariesByUserId(userId)).thenReturn(
                Map.of(archivedCourseId, new CourseSummaryView(archivedCourseId, "Historia", "#059669", true))
        );

        IcsCalendarFeed feed = service.getIcsFeed(VALID_TOKEN, "127.0.0.1");

        verify(rateLimiter).checkAndConsume("127.0.0.1");
        assertThat(feed.eventCount()).isEqualTo(1);
        assertThat(feed.content()).contains("[Historia] Tarea pendiente curso archivado");
    }

    @Test
    void rejectsMalformedOrUnknownTokensWith404AndEnforcesRateLimitFirst() {
        assertThatThrownBy(() -> service.getIcsFeed("short", "127.0.0.1"))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(tokenLookupPort, never()).findActiveByCalendarTokenHash(anyString());

        when(tokenHasher.hash(VALID_TOKEN)).thenReturn(HASH);
        when(tokenLookupPort.findActiveByCalendarTokenHash(HASH)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getIcsFeed(VALID_TOKEN, "127.0.0.1"))
                .isInstanceOf(ResourceNotFoundException.class);

        doThrow(new TooManyRequestsException("limit", 30L))
                .when(rateLimiter).checkAndConsume("10.0.0.1");
        assertThatThrownBy(() -> service.getIcsFeed(VALID_TOKEN, "10.0.0.1"))
                .isInstanceOf(TooManyRequestsException.class);
    }
}
