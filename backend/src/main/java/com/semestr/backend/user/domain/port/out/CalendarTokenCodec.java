package com.semestr.backend.user.domain.port.out;

public interface CalendarTokenCodec {

    String generateOpaqueToken();

    String hashToken(String rawToken);
}
