package com.semestr.backend.user.infrastructure.adapter.in.web;

import com.semestr.backend.user.domain.model.FieldPatch;
import com.semestr.backend.user.domain.model.UpdateUserProfileCommand;
import com.semestr.backend.user.domain.model.UserAccount;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.UUID;

@Schema(description = "Actualización parcial del perfil. Los campos omitidos no se modifican.")
public class UpdateUserProfileRequest {

    @Schema(description = "Nombre completo del estudiante", example = "Lucía Paredes", nullable = false)
    @Size(max = UserAccount.MAX_NAME_LENGTH, message = "El nombre no puede superar los 100 caracteres")
    private String name;
    private boolean nameProvided;

    @Schema(
            description = "Identificador de zona horaria IANA válido",
            example = "America/Lima",
            nullable = false
    )
    @Size(
            max = UserAccount.MAX_TIMEZONE_LENGTH,
            message = "La zona horaria no es válida. Usa un identificador IANA, por ejemplo America/Lima"
    )
    private String timezone;
    private boolean timezoneProvided;

    @Schema(
            description = "Formato preferido para mostrar fechas",
            allowableValues = {"WEEKDAY_LONG", "WEEKDAY_SHORT", "MEDIUM", "SHORT", "ISO"},
            nullable = false,
            example = "WEEKDAY_LONG"
    )
    @Pattern(
            regexp = "WEEKDAY_LONG|WEEKDAY_SHORT|MEDIUM|SHORT|ISO",
            message = "El formato de fecha no es válido"
    )
    private String dateFormat;
    private boolean dateFormatProvided;

    @Schema(
            description = "Nivel educativo opcional (enviar null elimina el valor)",
            allowableValues = {"UNIVERSIDAD", "INSTITUTO", "MAESTRIA", "DOCTORADO", "OTRO"},
            nullable = true,
            example = "MAESTRIA"
    )
    @Pattern(
            regexp = "UNIVERSIDAD|INSTITUTO|MAESTRIA|DOCTORADO|OTRO",
            message = "El nivel educativo no es válido"
    )
    private String educationLevel;
    private boolean educationLevelProvided;

    @Schema(
            description = "Anticipación por defecto del recordatorio en minutos (enviar null elimina el valor)",
            nullable = true,
            example = "1440"
    )
    @PositiveOrZero(message = "La anticipación del recordatorio no puede ser negativa")
    @Max(
            value = UserAccount.MAX_DEFAULT_REMINDER_MINUTES,
            message = "La anticipación del recordatorio no puede superar los 40320 minutos"
    )
    private Integer defaultReminderMinutes;
    private boolean defaultReminderMinutesProvided;

    public UpdateUserProfileRequest() {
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

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
        this.timezoneProvided = true;
    }

    public boolean hasTimezone() {
        return timezoneProvided;
    }

    public String getDateFormat() {
        return dateFormat;
    }

    public void setDateFormat(String dateFormat) {
        this.dateFormat = dateFormat;
        this.dateFormatProvided = true;
    }

    public boolean hasDateFormat() {
        return dateFormatProvided;
    }

    public String getEducationLevel() {
        return educationLevel;
    }

    public void setEducationLevel(String educationLevel) {
        this.educationLevel = educationLevel;
        this.educationLevelProvided = true;
    }

    public boolean hasEducationLevel() {
        return educationLevelProvided;
    }

    public Integer getDefaultReminderMinutes() {
        return defaultReminderMinutes;
    }

    public void setDefaultReminderMinutes(Integer defaultReminderMinutes) {
        this.defaultReminderMinutes = defaultReminderMinutes;
        this.defaultReminderMinutesProvided = true;
    }

    public boolean hasDefaultReminderMinutes() {
        return defaultReminderMinutesProvided;
    }

    public UpdateUserProfileCommand toCommand(UUID userId) {
        return new UpdateUserProfileCommand(
                userId,
                nameProvided ? FieldPatch.of(name) : FieldPatch.absent(),
                timezoneProvided ? FieldPatch.of(timezone) : FieldPatch.absent(),
                dateFormatProvided ? FieldPatch.of(dateFormat) : FieldPatch.absent(),
                educationLevelProvided ? FieldPatch.of(educationLevel) : FieldPatch.absent(),
                defaultReminderMinutesProvided ? FieldPatch.of(defaultReminderMinutes) : FieldPatch.absent()
        );
    }
}
