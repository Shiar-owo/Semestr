package com.semestr.backend.calendar.domain.model;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Generador puro Java 21 de calendarios iCalendar (RFC 5545) con CRLF,
 * plegado de líneas a 75 octetos UTF-8 y escape de texto (VIS-10, RN-12).
 */
public final class IcsFormatter {

    private static final String CRLF = "\r\n";
    private static final int MAX_LINE_OCTETS = 75;
    private static final String UID_DOMAIN = "@semestr.app";
    private static final DateTimeFormatter UTC_DATE_TIME_FORMAT =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("yyyyMMdd", Locale.ROOT);

    private IcsFormatter() {
    }

    public static IcsCalendarFeed format(List<CalendarEventItem> items, ZoneId userZone, Instant now) {
        Objects.requireNonNull(items, "items is required");
        Objects.requireNonNull(userZone, "userZone is required");
        Objects.requireNonNull(now, "now is required");

        StringBuilder sb = new StringBuilder(1024);
        String dtStamp = UTC_DATE_TIME_FORMAT.format(now);

        appendLine(sb, "BEGIN:VCALENDAR");
        appendLine(sb, "VERSION:2.0");
        appendLine(sb, "PRODID:-//Semestr//Agenda Academica//ES");
        appendLine(sb, "CALSCALE:GREGORIAN");
        appendLine(sb, "METHOD:PUBLISH");
        appendLine(sb, "X-WR-CALNAME:Semestr — Agenda Académica");
        appendLine(sb, "X-WR-TIMEZONE:" + userZone.getId());
        appendLine(sb, "REFRESH-INTERVAL;VALUE=DURATION:PT1H");
        appendLine(sb, "X-PUBLISHED-TTL:PT1H");

        for (CalendarEventItem item : items) {
            appendEvent(sb, item, userZone, dtStamp);
        }

        appendLine(sb, "END:VCALENDAR");
        return new IcsCalendarFeed(sb.toString(), items.size());
    }

    private static void appendEvent(StringBuilder sb, CalendarEventItem item, ZoneId userZone, String dtStamp) {
        appendLine(sb, "BEGIN:VEVENT");
        appendLine(sb, "UID:" + item.id() + UID_DOMAIN);
        appendLine(sb, "DTSTAMP:" + dtStamp);
        if (item.updatedAt() != null) {
            appendLine(sb, "LAST-MODIFIED:" + UTC_DATE_TIME_FORMAT.format(item.updatedAt()));
        }

        if (item.allDay()) {
            LocalDate startDate = item.dueDate().atZone(userZone).toLocalDate();
            LocalDate endInclusive = item.endDate() != null
                    ? item.endDate().atZone(userZone).toLocalDate()
                    : startDate;
            LocalDate endExclusive = endInclusive.plusDays(1);
            appendLine(sb, "DTSTART;VALUE=DATE:" + DATE_FORMAT.format(startDate));
            appendLine(sb, "DTEND;VALUE=DATE:" + DATE_FORMAT.format(endExclusive));
        } else {
            Instant endInstant = item.endDate() != null ? item.endDate() : item.dueDate();
            appendLine(sb, "DTSTART:" + UTC_DATE_TIME_FORMAT.format(item.dueDate()));
            appendLine(sb, "DTEND:" + UTC_DATE_TIME_FORMAT.format(endInstant));
        }

        String summary = (item.courseName() != null && !item.courseName().isBlank())
                ? "[" + item.courseName().trim() + "] " + item.title()
                : item.title();
        appendLine(sb, "SUMMARY:" + escapeText(summary));
        appendLine(sb, "DESCRIPTION:" + escapeText(buildDescription(item)));
        appendLine(sb, "CATEGORIES:" + escapeText(item.type()));
        appendLine(sb, "STATUS:CONFIRMED");
        appendLine(sb, "END:VEVENT");
    }

    private static String buildDescription(CalendarEventItem item) {
        StringBuilder desc = new StringBuilder();
        if (item.courseName() != null && !item.courseName().isBlank()) {
            desc.append("Curso: ").append(item.courseName().trim()).append('\n');
        }
        desc.append("Tipo: ").append(item.type()).append('\n');
        desc.append("Prioridad: ").append(item.priority()).append('\n');
        desc.append("Estado: ").append(item.overdue() ? "Atrasada" : "Pendiente");
        if (item.description() != null && !item.description().isBlank()) {
            desc.append("\n\n").append(item.description().trim());
        }
        return desc.toString();
    }

    public static String escapeText(String raw) {
        if (raw == null || raw.isEmpty()) {
            return "";
        }
        return raw.replace("\\", "\\\\")
                .replace("\r\n", "\n")
                .replace("\r", "\n")
                .replace("\n", "\\n")
                .replace(";", "\\;")
                .replace(",", "\\,");
    }

    /**
     * Pliega una línea RFC 5545 en segmentos de hasta 75 octetos UTF-8
     * sin partir caracteres multibyte.
     */
    static String foldLine(String line) {
        byte[] allBytes = line.getBytes(StandardCharsets.UTF_8);
        if (allBytes.length <= MAX_LINE_OCTETS) {
            return line;
        }

        StringBuilder folded = new StringBuilder(line.length() + 16);
        int currentOctets = 0;
        int i = 0;
        while (i < line.length()) {
            int codePoint = line.codePointAt(i);
            int charCount = Character.charCount(codePoint);
            int charOctets = new String(Character.toChars(codePoint)).getBytes(StandardCharsets.UTF_8).length;

            if (currentOctets + charOctets > MAX_LINE_OCTETS && currentOctets > 0) {
                folded.append(CRLF).append(' ');
                currentOctets = 1; // espacio de continuación
            }
            folded.append(line, i, i + charCount);
            currentOctets += charOctets;
            i += charCount;
        }
        return folded.toString();
    }

    private static void appendLine(StringBuilder sb, String line) {
        sb.append(foldLine(line)).append(CRLF);
    }
}
