package com.semestr.backend.user.domain.port.in;

import java.util.UUID;

public interface RevokeCalendarTokenUseCase {

    void revoke(UUID userId);
}
