package com.semestr.backend.activity.infrastructure.adapter.in.web;

import com.semestr.backend.activity.domain.model.ActivityTodaySummary;
import com.semestr.backend.activity.domain.model.TodayActivitiesView;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Schema(description = "Vista de inicio Hoy con actividades atrasadas, del día y resumen semanal (VIS-08, VIS-09)")
public record TodayActivitiesResponse(
        @Schema(description = "Zona horaria IANA del usuario usada para calcular los límites del día y la semana", example = "America/Lima")
        String timezone,
        @Schema(description = "Fecha local actual del usuario (YYYY-MM-DD)", example = "2026-12-26")
        LocalDate date,
        @Schema(description = "Inicio de la semana ISO actual (lunes 00:00 local) en UTC")
        Instant weekStart,
        @Schema(description = "Fin exclusivo de la semana ISO actual (siguiente lunes 00:00 local) en UTC")
        Instant weekEnd,
        @Schema(description = "Contadores de resumen semanal (VIS-08)")
        SummaryResponse summary,
        @Schema(description = "Actividades pendientes vencidas según RN-04")
        List<ActivityResponse> overdue,
        @Schema(description = "Actividades pendientes no vencidas cuyo rango coincide con el día de hoy")
        List<ActivityResponse> today
) {

    public static TodayActivitiesResponse from(TodayActivitiesView view) {
        ActivityTodaySummary s = view.summary();
        return new TodayActivitiesResponse(
                view.timezone(),
                view.date(),
                view.weekStart(),
                view.weekEnd(),
                new SummaryResponse(
                        s.pendingCount(),
                        s.todayCount(),
                        s.overdueCount(),
                        s.completedThisWeekCount()
                ),
                view.overdue().stream().map(ActivityResponse::from).toList(),
                view.today().stream().map(ActivityResponse::from).toList()
        );
    }

    @Schema(description = "Indicadores agregados de actividades")
    public record SummaryResponse(
            @Schema(description = "Total de actividades pendientes activas (incluye atrasadas, hoy y próximas)")
            long pendingCount,
            @Schema(description = "Actividades pendientes no atrasadas programadas para hoy")
            long todayCount,
            @Schema(description = "Actividades pendientes atrasadas según RN-04")
            long overdueCount,
            @Schema(description = "Actividades completadas dentro de la semana ISO actual en la zona horaria del usuario")
            long completedThisWeekCount
    ) {
    }
}
