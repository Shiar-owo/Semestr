package com.semestr.backend.shared.infrastructure.web;

import java.util.regex.Pattern;

public final class LogPathSanitizer {

    private static final Pattern CALENDAR_ICS_PATH = Pattern.compile("^(/api/v1/calendar/)([^/?]+)(\\.ics)$");
    private static final Pattern CALENDAR_ANY_PATH = Pattern.compile("^(/api/v1/calendar/)([^/?]+)$");

    private LogPathSanitizer() {
    }

    /**
     * Enmascara el token secreto de solo lectura del enlace ICS en logs y respuestas de error (RNF-21).
     */
    public static String sanitize(String path) {
        if (path == null) {
            return null;
        }
        var icsMatcher = CALENDAR_ICS_PATH.matcher(path);
        if (icsMatcher.matches()) {
            return icsMatcher.group(1) + "[REDACTED]" + icsMatcher.group(3);
        }
        var anyMatcher = CALENDAR_ANY_PATH.matcher(path);
        if (anyMatcher.matches()) {
            return anyMatcher.group(1) + "[REDACTED]";
        }
        return path;
    }
}
