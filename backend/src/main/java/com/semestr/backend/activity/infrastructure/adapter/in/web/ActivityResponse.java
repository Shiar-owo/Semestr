package com.semestr.backend.activity.infrastructure.adapter.in.web;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.model.ActivityView;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

@Schema(description = "Representación de una actividad académica")
public record ActivityResponse(
        @Schema(description = "Identificador UUID de la actividad")
        UUID id,
        @Schema(description = "Identificador UUID del curso asociado (nullable)", nullable = true)
        UUID courseId,
        @Schema(description = "Título de la actividad")
        String title,
        @Schema(description = "Descripción opcional de la actividad", nullable = true)
        String description,
        @Schema(description = "Tipo de actividad")
        ActivityType type,
        @Schema(description = "Fecha y hora de entrega o inicio en UTC")
        Instant dueDate,
        @Schema(description = "Fecha y hora de fin opcional en UTC", nullable = true)
        Instant endDate,
        @Schema(description = "Indica si es de todo el día")
        boolean allDay,
        @Schema(description = "Prioridad de la actividad")
        ActivityPriority priority,
        @Schema(description = "Estado de la actividad (PENDIENTE o COMPLETADA)")
        ActivityStatus status,
        @Schema(description = "Indica si la actividad está atrasada según RN-04 (calculado dinámicamente, nunca persistido)")
        boolean overdue,
        @Schema(description = "Fecha y hora de completado en UTC (nullable)", nullable = true)
        Instant completedAt,
        @Schema(description = "Minutos de anticipación para recordatorio (nullable)", nullable = true)
        Integer remindBeforeMinutes,
        @Schema(description = "Fecha de creación en UTC")
        Instant createdAt,
        @Schema(description = "Fecha de última actualización en UTC")
        Instant updatedAt
) {

    public static ActivityResponse from(ActivityView view) {
        Activity activity = view.activity();
        return new ActivityResponse(
                activity.id(),
                activity.courseId(),
                activity.title(),
                activity.description(),
                activity.type(),
                activity.dueDate(),
                activity.endDate(),
                activity.allDay(),
                activity.priority(),
                activity.status(),
                view.overdue(),
                activity.completedAt(),
                activity.remindBeforeMinutes(),
                activity.createdAt(),
                activity.updatedAt()
        );
    }
}
