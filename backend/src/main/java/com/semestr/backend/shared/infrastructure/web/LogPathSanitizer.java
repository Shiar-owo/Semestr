package com.semestr.backend.shared.infrastructure.web;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class LogPathSanitizer {

    private static final Pattern CALENDAR_ICS_PATH = Pattern.compile("^(/api/v1/calendar/)([^/?]+)(\\.ics)$");
    private static final Pattern CALENDAR_ANY_PATH = Pattern.compile("^(/api/v1/calendar/)([^/?]+)$");
    private static final Pattern CALENDAR_URL_TOKEN =
            Pattern.compile("(/api/v1/calendar/)([^/?#\\s]+?)(\\.ics)?(?=[?#\\s]|$)");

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

    /**
     * Enmascara tokens ICS tanto en rutas relativas como en URLs completas o texto de breadcrumbs (RNF-21).
     */
    public static String sanitizeUrl(String value) {
        if (value == null || !value.contains("/api/v1/calendar/")) {
            return value;
        }
        Matcher matcher = CALENDAR_URL_TOKEN.matcher(value);
        StringBuilder result = new StringBuilder();
        while (matcher.find()) {
            String suffix = matcher.group(3) != null ? matcher.group(3) : "";
            String replacement = Matcher.quoteReplacement(matcher.group(1) + "[REDACTED]" + suffix);
            matcher.appendReplacement(result, replacement);
        }
        matcher.appendTail(result);
        return result.toString();
    }
}
