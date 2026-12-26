package com.semestr.backend.activity.infrastructure.adapter.in.web;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;
import com.semestr.backend.shared.domain.FieldPatch;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

@Schema(description = "Actualización parcial de una actividad. Los campos omitidos no se modifican.")
public class UpdateActivityRequest {

    @Schema(description = "UUID del curso asociado (enviar null desvincula la actividad)", nullable = true)
    private UUID courseId;
    private boolean courseIdProvided;

    @Schema(description = "Título de la actividad", example = "Práctica calificada 2", nullable = false)
    @Size(max = Activity.MAX_TITLE_LENGTH, message = "El título de la actividad no puede superar los 200 caracteres")
    private String title;
    private boolean titleProvided;

    @Schema(description = "Descripción de la actividad (enviar null elimina el valor)", nullable = true)
    @Size(max = Activity.MAX_DESCRIPTION_LENGTH, message = "La descripción de la actividad no puede superar los 5000 caracteres")
    private String description;
    private boolean descriptionProvided;

    @Schema(description = "Tipo de actividad", nullable = false)
    private ActivityType type;
    private boolean typeProvided;

    @Schema(description = "Fecha y hora de entrega o inicio en UTC (ISO-8601)", nullable = false)
    private Instant dueDate;
    private boolean dueDateProvided;

    @Schema(description = "Fecha y hora de fin en UTC (enviar null elimina el valor)", nullable = true)
    private Instant endDate;
    private boolean endDateProvided;

    @Schema(description = "Indica si es de todo el día", nullable = false)
    private Boolean allDay;
    private boolean allDayProvided;

    @Schema(description = "Prioridad de la actividad", nullable = false)
    private ActivityPriority priority;
    private boolean priorityProvided;

    @Schema(description = "Minutos de anticipación para recordatorio (enviar null elimina el valor)", nullable = true)
    @Min(value = 0, message = "La anticipación del recordatorio no puede ser negativa")
    private Integer remindBeforeMinutes;
    private boolean remindBeforeMinutesProvided;

    public UpdateActivityRequest() {
    }

    public UUID getCourseId() {
        return courseId;
    }

    public void setCourseId(UUID courseId) {
        this.courseId = courseId;
        this.courseIdProvided = true;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
        this.titleProvided = true;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
        this.descriptionProvided = true;
    }

    public ActivityType getType() {
        return type;
    }

    public void setType(ActivityType type) {
        this.type = type;
        this.typeProvided = true;
    }

    public Instant getDueDate() {
        return dueDate;
    }

    public void setDueDate(Instant dueDate) {
        this.dueDate = dueDate;
        this.dueDateProvided = true;
    }

    public Instant getEndDate() {
        return endDate;
    }

    public void setEndDate(Instant endDate) {
        this.endDate = endDate;
        this.endDateProvided = true;
    }

    public Boolean getAllDay() {
        return allDay;
    }

    public void setAllDay(Boolean allDay) {
        this.allDay = allDay;
        this.allDayProvided = true;
    }

    public ActivityPriority getPriority() {
        return priority;
    }

    public void setPriority(ActivityPriority priority) {
        this.priority = priority;
        this.priorityProvided = true;
    }

    public Integer getRemindBeforeMinutes() {
        return remindBeforeMinutes;
    }

    public void setRemindBeforeMinutes(Integer remindBeforeMinutes) {
        this.remindBeforeMinutes = remindBeforeMinutes;
        this.remindBeforeMinutesProvided = true;
    }

    public UpdateActivityCommand toCommand(UUID activityId, UUID userId) {
        return new UpdateActivityCommand(
                activityId,
                userId,
                courseIdProvided ? FieldPatch.of(courseId) : FieldPatch.absent(),
                titleProvided ? FieldPatch.of(title) : FieldPatch.absent(),
                descriptionProvided ? FieldPatch.of(description) : FieldPatch.absent(),
                typeProvided ? FieldPatch.of(type) : FieldPatch.absent(),
                dueDateProvided ? FieldPatch.of(dueDate) : FieldPatch.absent(),
                endDateProvided ? FieldPatch.of(endDate) : FieldPatch.absent(),
                allDayProvided ? FieldPatch.of(allDay) : FieldPatch.absent(),
                priorityProvided ? FieldPatch.of(priority) : FieldPatch.absent(),
                remindBeforeMinutesProvided ? FieldPatch.of(remindBeforeMinutes) : FieldPatch.absent()
        );
    }
}
