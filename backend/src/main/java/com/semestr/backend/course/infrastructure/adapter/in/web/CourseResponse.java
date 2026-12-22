package com.semestr.backend.course.infrastructure.adapter.in.web;

import com.semestr.backend.course.domain.model.Course;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

public record CourseResponse(
        @Schema(description = "Identificador único del curso")
        UUID id,

        @Schema(description = "Nombre del curso", example = "Cálculo II")
        String name,

        @Schema(description = "Código del curso", nullable = true, example = "MAT-201")
        String code,

        @Schema(description = "Nombre del profesor", nullable = true, example = "Dr. Juan Pérez")
        String professor,

        @Schema(description = "Período informativo", nullable = true, example = "2026-II")
        String period,

        @Schema(description = "Descripción opcional del curso", nullable = true, example = "Cálculo multivariable e integrales múltiples")
        String description,

        @Schema(description = "Color hexadecimal #RRGGBB", example = "#2563EB")
        String color,

        @Schema(description = "Indica si el curso está archivado", example = "false")
        boolean archived,

        @Schema(description = "Fecha de creación en UTC")
        Instant createdAt,

        @Schema(description = "Última fecha de actualización en UTC")
        Instant updatedAt
) {

    public static CourseResponse from(Course course) {
        return new CourseResponse(
                course.id(),
                course.name(),
                course.code(),
                course.professor(),
                course.period(),
                course.description(),
                course.color(),
                course.archived(),
                course.createdAt(),
                course.updatedAt()
        );
    }
}
