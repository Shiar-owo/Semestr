package com.semestr.backend.auth.domain.model;

public final class RateLimitDurationFormatter {

    private RateLimitDurationFormatter() {
    }

    public static String formatSpanish(long seconds) {
        long safeSeconds = Math.max(1L, seconds);
        if (safeSeconds >= 60L) {
            long minutes = (safeSeconds + 59L) / 60L;
            return minutes == 1L ? "1 minuto" : minutes + " minutos";
        }
        return safeSeconds == 1L ? "1 segundo" : safeSeconds + " segundos";
    }
}
