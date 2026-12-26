package com.semestr.backend.user.domain.model;

import java.util.UUID;

public record UserProfile(
        UUID id,
        String name,
        String email,
        String timezone,
        String dateFormat,
        String educationLevel,
        Integer defaultReminderMinutes,
        boolean hasCalendarToken
) {

    public static UserProfile from(UserAccount account) {
        return new UserProfile(
                account.id(),
                account.name(),
                account.email(),
                account.timezone(),
                account.dateFormat(),
                account.educationLevel(),
                account.defaultReminderMinutes(),
                account.calendarTokenHash() != null
        );
    }
}
