package com.semestr.backend.user.domain.port.in;

import com.semestr.backend.user.domain.model.GeneratedCalendarToken;
import java.util.UUID;

public interface GenerateCalendarTokenUseCase {

    GeneratedCalendarToken generateOrRegenerate(UUID userId);
}
