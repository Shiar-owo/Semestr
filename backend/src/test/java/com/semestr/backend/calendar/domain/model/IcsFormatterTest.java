package com.semestr.backend.calendar.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class IcsFormatterTest {

    private static final Instant NOW = Instant.parse("2026-12-26T20:00:00Z");
    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    @Test
    void formatsEmptyCalendarWithRfc5545HeadersAndCrlf() {
        IcsCalendarFeed feed = IcsFormatter.format(List.of(), LIMA, NOW);

        assertThat(feed.eventCount()).isZero();
        assertThat(feed.content())
                .startsWith("BEGIN:VCALENDAR\r\n")
                .contains("VERSION:2.0\r\n")
                .contains("X-WR-TIMEZONE:America/Lima\r\n")
                .contains("REFRESH-INTERVAL;VALUE=DURATION:PT1H\r\n")
                .endsWith("END:VCALENDAR\r\n");
    }

    @Test
    void formatsTimedAllDayMultiDayAndOverdueEventsCorrectly() {
        UUID timedId = UUID.fromString("11111111-1111-1111-1111-111111111111");
        UUID allDayId = UUID.fromString("22222222-2222-2222-2222-222222222222");

        CalendarEventItem timed = new CalendarEventItem(
                timedId,
                "Examen, unidad 1; repaso \\ final",
                "Línea 1\nLínea 2",
                "Cálculo II",
                "EXAMEN",
                "ALTA",
                Instant.parse("2026-12-27T15:00:00Z"),
                Instant.parse("2026-12-27T17:00:00Z"),
                false,
                false,
                NOW
        );

        // 2026-12-21T04:00:00Z es 2026-12-20 23:00 en America/Lima
        CalendarEventItem allDayOverdue = new CalendarEventItem(
                allDayId,
                "Entrega atrasada",
                null,
                null,
                "TAREA",
                "MEDIA",
                Instant.parse("2026-12-21T04:00:00Z"),
                null,
                true,
                true,
                NOW
        );

        String ics = IcsFormatter.format(List.of(timed, allDayOverdue), LIMA, NOW).content();
        String unfolded = ics.replace("\r\n ", "");

        assertThat(unfolded)
                .contains("UID:" + timedId + "@semestr.app\r\n")
                .contains("DTSTART:20261227T150000Z\r\n")
                .contains("DTEND:20261227T170000Z\r\n")
                .contains("SUMMARY:[Cálculo II] Examen\\, unidad 1\\; repaso \\\\ final\r\n")
                .contains("Estado: Pendiente\\n\\nLínea 1\\nLínea 2\r\n")
                .contains("UID:" + allDayId + "@semestr.app\r\n")
                .contains("DTSTART;VALUE=DATE:20261220\r\n")
                .contains("DTEND;VALUE=DATE:20261221\r\n")
                .contains("Estado: Atrasada\r\n");
    }

    @Test
    void foldsLongUtf8LinesAt75OctetsWithoutSplittingMultibyteCharacters() {
        String longTitle = "Presentación académica extraordinariamente extensa sobre programación concurrente en español con ñandú y cálculo";
        CalendarEventItem item = new CalendarEventItem(
                UUID.randomUUID(),
                longTitle,
                null,
                "Arquitectura",
                "EXPOSICION",
                "ALTA",
                Instant.parse("2026-12-28T15:00:00Z"),
                null,
                false,
                false,
                NOW
        );

        String ics = IcsFormatter.format(List.of(item), LIMA, NOW).content();
        for (String line : ics.split("\r\n")) {
            assertThat(line.getBytes(StandardCharsets.UTF_8).length)
                    .as("Line exceeds 75 UTF-8 octets: %s", line)
                    .isLessThanOrEqualTo(75);
        }
        assertThat(ics.replace("\r\n ", "")).contains(longTitle);
    }
}
