package com.semestr.backend.course.infrastructure.adapter.in.web;

import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.model.UpdateCourseCommand;
import com.semestr.backend.shared.domain.FieldPatch;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

@Schema(description = "Actualización parcial de un curso. Los campos omitidos no se modifican.")
public class UpdateCourseRequest {

    @Schema(description = "Nombre del curso", example = "Cálculo II", nullable = false)
    @Size(max = Course.MAX_NAME_LENGTH, message = "El nombre del curso no puede superar los 120 caracteres")
    private String name;
    private boolean nameProvided;

    @Schema(description = "Código del curso (enviar null elimina el valor)", nullable = true, example = "MAT-201")
    @Size(max = Course.MAX_CODE_LENGTH, message = "El código del curso no puede superar los 30 caracteres")
    private String code;
    private boolean codeProvided;

    @Schema(description = "Nombre del profesor (enviar null elimina el valor)", nullable = true, example = "Dr. Juan Pérez")
    @Size(max = Course.MAX_PROFESSOR_LENGTH, message = "El nombre del profesor no puede superar los 120 caracteres")
    private String professor;
    private boolean professorProvided;

    @Schema(description = "Período informativo (enviar null elimina el valor)", nullable = true, example = "2026-II")
    @Size(max = Course.MAX_PERIOD_LENGTH, message = "El período no puede superar los 30 caracteres")
    private String period;
    private boolean periodProvided;

    @Schema(description = "Descripción opcional del curso (enviar null elimina el valor)", nullable = true, example = "Cálculo multivariable e integrales múltiples")
    @Size(max = Course.MAX_DESCRIPTION_LENGTH, message = "La descripción del curso no puede superar los 1000 caracteres")
    private String description;
    private boolean descriptionProvided;

    @Schema(description = "Color hexadecimal #RRGGBB", example = "#059669", nullable = false)
    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "El color debe tener formato hexadecimal #RRGGBB")
    private String color;
    private boolean colorProvided;

    @Schema(description = "Indica si el curso está archivado (true archiva, false restaura)", nullable = false)
    private Boolean archived;
    private boolean archivedProvided;

    public UpdateCourseRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
        this.nameProvided = true;
    }

    public boolean hasName() {
        return nameProvided;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
        this.codeProvided = true;
    }

    public boolean hasCode() {
        return codeProvided;
    }

    public String getProfessor() {
        return professor;
    }

    public void setProfessor(String professor) {
        this.professor = professor;
        this.professorProvided = true;
    }

    public boolean hasProfessor() {
        return professorProvided;
    }

    public String getPeriod() {
        return period;
    }

    public void setPeriod(String period) {
        this.period = period;
        this.periodProvided = true;
    }

    public boolean hasPeriod() {
        return periodProvided;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
        this.descriptionProvided = true;
    }

    public boolean hasDescription() {
        return descriptionProvided;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
        this.colorProvided = true;
    }

    public boolean hasColor() {
        return colorProvided;
    }

    public Boolean getArchived() {
        return archived;
    }

    public void setArchived(Boolean archived) {
        this.archived = archived;
        this.archivedProvided = true;
    }

    public boolean hasArchived() {
        return archivedProvided;
    }

    public UpdateCourseCommand toCommand(UUID courseId, UUID userId) {
        return new UpdateCourseCommand(
                courseId,
                userId,
                nameProvided ? FieldPatch.of(name) : FieldPatch.absent(),
                codeProvided ? FieldPatch.of(code) : FieldPatch.absent(),
                professorProvided ? FieldPatch.of(professor) : FieldPatch.absent(),
                periodProvided ? FieldPatch.of(period) : FieldPatch.absent(),
                descriptionProvided ? FieldPatch.of(description) : FieldPatch.absent(),
                colorProvided ? FieldPatch.of(color) : FieldPatch.absent(),
                archivedProvided ? FieldPatch.of(archived) : FieldPatch.absent()
        );
    }
}
