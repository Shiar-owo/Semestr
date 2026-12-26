package com.semestr.backend.user.infrastructure.adapter.in.web;

import com.semestr.backend.user.domain.model.GeneratedCalendarToken;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

@Schema(description = "Enlace privado ICS recién generado (se muestra una sola vez, RN-12)")
public record CalendarTokenResponse(
        @Schema(description = "Token secreto aleatorio de 256 bits (Base64URL)")
        String token,
        @Schema(description = "Ruta relativa del feed ICS de solo lectura", example = "/api/v1/calendar/<token>.ics")
        String feedPath,
        @Schema(description = "Marca temporal UTC de generación")
        Instant generatedAt
) {

    public static CalendarTokenResponse from(GeneratedCalendarToken generated) {
        return new CalendarTokenResponse(
                generated.token(),
                generated.feedPath(),
                generated.generatedAt()
        );
    }
}
