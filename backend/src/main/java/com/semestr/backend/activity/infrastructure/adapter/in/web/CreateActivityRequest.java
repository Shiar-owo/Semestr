package com.semestr.backend.activity.infrastructure.adapter.in.web;

import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

@Schema(description = "Datos para crear una actividad académica propia del estudiante. Soporta captura rápida (ACT-10) enviando únicamente title y dueDate.")
public record CreateActivityRequest(
        @Schema(description = "UUID opcional generado por el cliente (RNF-19)", nullable = true)
        UUID id,

        @Schema(description = "UUID del curso asociado (opcional, debe pertenecer al usuario; null si se omite)", nullable = true)
        UUID courseId,

        @Schema(description = "Título de la actividad", example = "Práctica calificada 2", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank(message = "El título de la actividad es obligatorio")
        @Size(max = 200, message = "El título de la actividad no puede superar los 200 caracteres")
        String title,

        @Schema(description = "Descripción opcional de la actividad", nullable = true, example = "Temas 4 y 5 del sílabo")
        @Size(max = 5000, message = "La descripción de la actividad no puede superar los 5000 caracteres")
        String description,

        @Schema(description = "Tipo de actividad (por defecto TAREA en captura rápida)", nullable = true, defaultValue = "TAREA", example = "TAREA")
        ActivityType type,

        @Schema(description = "Fecha y hora de entrega o inicio en UTC (ISO-8601)", example = "2026-12-30T23:59:00Z", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull(message = "La fecha de entrega es obligatoria")
        Instant dueDate,

        @Schema(description = "Fecha y hora de fin opcional en UTC (debe ser >= dueDate)", nullable = true, example = "2026-12-31T01:59:00Z")
        Instant endDate,

        @Schema(description = "Indica si es de todo el día (por defecto false)", nullable = true, defaultValue = "false", example = "false")
        Boolean allDay,

        @Schema(description = "Prioridad (por defecto MEDIA en captura rápida)", nullable = true, defaultValue = "MEDIA", example = "MEDIA")
        ActivityPriority priority,

        @Schema(description = "Minutos de anticipación para recordatorio (null usa valor por defecto del usuario)", nullable = true, example = "1440")
        @Min(value = 0, message = "La anticipación del recordatorio no puede ser negativa")
        Integer remindBeforeMinutes
) {

    public CreateActivityCommand toCommand(UUID userId) {
        return new CreateActivityCommand(
                id,
                userId,
                courseId,
                title,
                description,
                type,
                dueDate,
                endDate,
                allDay,
                priority,
                remindBeforeMinutes
        );
    }
}
