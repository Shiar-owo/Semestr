package com.semestr.backend.activity.infrastructure.adapter.in.web;

import com.semestr.backend.activity.domain.model.ActivityPageView;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

@Schema(description = "Respuesta paginada de actividades")
public record PagedActivitiesResponse(
        @Schema(description = "Actividades de la página actual")
        List<ActivityResponse> content,
        @Schema(description = "Índice de página (0-based)")
        int page,
        @Schema(description = "Tamaño de página")
        int size,
        @Schema(description = "Total de actividades encontradas")
        long totalElements,
        @Schema(description = "Total de páginas")
        int totalPages
) {

    public static PagedActivitiesResponse from(ActivityPageView page) {
        return new PagedActivitiesResponse(
                page.content().stream().map(ActivityResponse::from).toList(),
                page.page(),
                page.size(),
                page.totalElements(),
                page.totalPages()
        );
    }
}
