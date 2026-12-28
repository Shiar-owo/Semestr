package com.semestr.backend.user.api;

import java.util.UUID;

public record CalendarUserView(
        UUID userId,
        String timezone
) {
}
