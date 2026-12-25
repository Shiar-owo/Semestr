package com.semestr.backend.user.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;

public enum DateFormatPreference {
    WEEKDAY_LONG,
    WEEKDAY_SHORT,
    MEDIUM,
    SHORT,
    ISO;

    public static final DateFormatPreference DEFAULT = WEEKDAY_LONG;

    public static DateFormatPreference fromCode(String code) {
        if (code == null || code.isBlank()) {
            throw new BusinessRuleViolationException("El formato de fecha no es válido");
        }
        try {
            return DateFormatPreference.valueOf(code.trim());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleViolationException("El formato de fecha no es válido");
        }
    }
}
