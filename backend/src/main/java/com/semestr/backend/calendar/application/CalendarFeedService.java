package com.semestr.backend.calendar.application;

import com.semestr.backend.activity.api.CalendarActivitiesPort;
import com.semestr.backend.activity.api.CalendarActivityView;
import com.semestr.backend.calendar.domain.model.CalendarEventItem;
import com.semestr.backend.calendar.domain.model.IcsCalendarFeed;
import com.semestr.backend.calendar.domain.model.IcsFormatter;
import com.semestr.backend.calendar.domain.port.in.GetIcsFeedUseCase;
import com.semestr.backend.calendar.domain.port.out.CalendarFeedRateLimiter;
import com.semestr.backend.calendar.domain.port.out.CalendarTokenHasher;
import com.semestr.backend.course.api.CourseSummaryPort;
import com.semestr.backend.course.api.CourseSummaryView;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.api.CalendarTokenLookupPort;
import com.semestr.backend.user.api.CalendarUserView;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CalendarFeedService implements GetIcsFeedUseCase {

    private static final Logger log = LoggerFactory.getLogger(CalendarFeedService.class);
    private static final String NOT_FOUND_MESSAGE = "Calendario no encontrado";
    private static final ZoneId DEFAULT_TIMEZONE = ZoneId.of("America/Lima");
    private static final Pattern VALID_TOKEN_FORMAT = Pattern.compile("^[A-Za-z0-9_-]{22,128}$");

    private final CalendarFeedRateLimiter rateLimiter;
    private final CalendarTokenHasher tokenHasher;
    private final CalendarTokenLookupPort tokenLookupPort;
    private final CalendarActivitiesPort calendarActivitiesPort;
    private final CourseSummaryPort courseSummaryPort;
    private final Clock clock;

    public CalendarFeedService(
            CalendarFeedRateLimiter rateLimiter,
            CalendarTokenHasher tokenHasher,
            CalendarTokenLookupPort tokenLookupPort,
            CalendarActivitiesPort calendarActivitiesPort,
            CourseSummaryPort courseSummaryPort,
            Clock clock
    ) {
        this.rateLimiter = rateLimiter;
        this.tokenHasher = tokenHasher;
        this.tokenLookupPort = tokenLookupPort;
        this.calendarActivitiesPort = calendarActivitiesPort;
        this.courseSummaryPort = courseSummaryPort;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public IcsCalendarFeed getIcsFeed(String rawToken, String clientKey) {
        rateLimiter.checkAndConsume(clientKey);

        if (rawToken == null || !VALID_TOKEN_FORMAT.matcher(rawToken).matches()) {
            log.warn("calendar_feed_not_found reason=invalid_format");
            throw new ResourceNotFoundException(NOT_FOUND_MESSAGE);
        }

        String tokenHash = tokenHasher.hash(rawToken);
        CalendarUserView user = tokenLookupPort.findActiveByCalendarTokenHash(tokenHash)
                .orElseThrow(() -> {
                    log.warn("calendar_feed_not_found reason=unknown_or_revoked");
                    return new ResourceNotFoundException(NOT_FOUND_MESSAGE);
                });

        Instant now = Instant.now(clock);
        ZoneId userZone = resolveZone(user.timezone());
        List<CalendarActivityView> activities = calendarActivitiesPort.findAllPendingForCalendar(user.userId());
        Map<UUID, CourseSummaryView> courses = courseSummaryPort.findActiveCourseSummariesByUserId(user.userId());

        List<CalendarEventItem> items = activities.stream()
                .map(activity -> toEventItem(activity, courses, now, userZone))
                .toList();

        IcsCalendarFeed feed = IcsFormatter.format(items, userZone, now);
        log.info("calendar_feed_served userId={} eventCount={}", user.userId(), feed.eventCount());
        return feed;
    }

    private static CalendarEventItem toEventItem(
            CalendarActivityView activity,
            Map<UUID, CourseSummaryView> courses,
            Instant now,
            ZoneId userZone
    ) {
        CourseSummaryView course = activity.courseId() != null ? courses.get(activity.courseId()) : null;
        boolean overdue = isOverdue(activity, now, userZone);
        return new CalendarEventItem(
                activity.id(),
                activity.title(),
                activity.description(),
                course != null ? course.name() : null,
                activity.type(),
                activity.priority(),
                activity.dueDate(),
                activity.endDate(),
                activity.allDay(),
                overdue,
                activity.updatedAt()
        );
    }

    private static boolean isOverdue(CalendarActivityView activity, Instant now, ZoneId userZone) {
        Instant deadline = activity.endDate() != null ? activity.endDate() : activity.dueDate();
        if (activity.allDay()) {
            LocalDate nowDate = now.atZone(userZone).toLocalDate();
            LocalDate dueDate = deadline.atZone(userZone).toLocalDate();
            return nowDate.isAfter(dueDate);
        }
        return deadline.isBefore(now);
    }

    private static ZoneId resolveZone(String rawTimezone) {
        if (rawTimezone == null || rawTimezone.isBlank()) {
            return DEFAULT_TIMEZONE;
        }
        try {
            return ZoneId.of(rawTimezone.trim());
        } catch (DateTimeException ex) {
            return DEFAULT_TIMEZONE;
        }
    }
}
