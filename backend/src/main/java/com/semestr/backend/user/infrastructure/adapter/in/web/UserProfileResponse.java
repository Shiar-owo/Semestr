package com.semestr.backend.user.infrastructure.adapter.in.web;

import com.semestr.backend.user.domain.model.UserProfile;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

public record UserProfileResponse(
        @Schema(description = "Identificador único del usuario")
        UUID id,

        @Schema(description = "Nombre completo del estudiante", example = "Lucía Paredes")
        String name,

        @Schema(description = "Correo electrónico registrado", example = "lucia@universidad.edu.pe")
        String email,

        @Schema(description = "Identificador de zona horaria IANA", example = "America/Lima")
        String timezone,

        @Schema(
                description = "Formato preferido para mostrar fechas",
                allowableValues = {"WEEKDAY_LONG", "WEEKDAY_SHORT", "MEDIUM", "SHORT", "ISO"},
                example = "WEEKDAY_LONG"
        )
        String dateFormat,

        @Schema(
                description = "Nivel educativo del estudiante",
                allowableValues = {"UNIVERSIDAD", "INSTITUTO", "MAESTRIA", "DOCTORADO", "OTRO"},
                nullable = true,
                example = "UNIVERSIDAD"
        )
        String educationLevel,

        @Schema(
                description = "Anticipación por defecto del recordatorio en minutos (null = sin recordatorio)",
                nullable = true,
                example = "1440"
        )
        Integer defaultReminderMinutes,

        @Schema(description = "Indica si el usuario tiene un enlace ICS privado activo (VIS-10)")
        boolean hasCalendarToken
) {

    public static UserProfileResponse from(UserProfile profile) {
        return new UserProfileResponse(
                profile.id(),
                profile.name(),
                profile.email(),
                profile.timezone(),
                profile.dateFormat(),
                profile.educationLevel(),
                profile.defaultReminderMinutes(),
                profile.hasCalendarToken()
        );
    }
}
