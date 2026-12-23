package com.semestr.backend.course.infrastructure.adapter.in.web;

import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.CreateCourseCommand;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

@Schema(description = "Datos para crear un curso propio del estudiante")
public record CreateCourseRequest(
        @Schema(description = "UUID opcional generado por el cliente (RNF-19)", nullable = true)
        UUID id,

        @Schema(description = "Nombre del curso", example = "Cálculo II")
        @NotBlank(message = "El nombre del curso es obligatorio")
        @Size(max = Course.MAX_NAME_LENGTH, message = "El nombre del curso no puede superar los 120 caracteres")
        String name,

        @Schema(description = "Código del curso", nullable = true, example = "MAT-201")
        @Size(max = Course.MAX_CODE_LENGTH, message = "El código del curso no puede superar los 30 caracteres")
        String code,

        @Schema(description = "Nombre del profesor", nullable = true, example = "Dr. Juan Pérez")
        @Size(max = Course.MAX_PROFESSOR_LENGTH, message = "El nombre del profesor no puede superar los 120 caracteres")
        String professor,

        @Schema(description = "Período informativo", nullable = true, example = "2026-II")
        @Size(max = Course.MAX_PERIOD_LENGTH, message = "El período no puede superar los 30 caracteres")
        String period,

        @Schema(description = "Descripción opcional del curso", nullable = true, example = "Cálculo multivariable e integrales múltiples")
        @Size(max = Course.MAX_DESCRIPTION_LENGTH, message = "La descripción del curso no puede superar los 1000 caracteres")
        String description,

        @Schema(description = "Color hexadecimal #RRGGBB (por defecto #2563EB)", nullable = true, example = "#2563EB")
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "El color debe tener formato hexadecimal #RRGGBB")
        String color
) {

    public CreateCourseCommand toCommand(UUID userId) {
        return new CreateCourseCommand(id, userId, name, code, professor, period, description, color);
    }
}
