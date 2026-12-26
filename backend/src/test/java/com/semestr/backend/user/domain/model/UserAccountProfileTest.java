package com.semestr.backend.user.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class UserAccountProfileTest {

    private static final Instant CREATED_AT = Instant.parse("2026-12-20T12:00:00Z");
    private static final Instant UPDATED_AT = Instant.parse("2026-12-21T18:30:00Z");

    private static UserAccount baseAccount() {
        return new UserAccount(
                UUID.fromString("11111111-1111-1111-1111-111111111111"),
                "Lucía Paredes",
                "lucia@universidad.edu.pe",
                "$2a$10$hashed",
                "America/Lima",
                "WEEKDAY_LONG",
                "UNIVERSIDAD",
                60,
                null,
                CREATED_AT,
                CREATED_AT,
                null
        );
    }

    @Test
    void updatesProvidedFieldsAndPreservesUntouchedAndImmutableFields() {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.of("  Lucía M. Paredes  "),
                FieldPatch.of("America/Bogota"),
                FieldPatch.of("SHORT"),
                FieldPatch.absent(),
                FieldPatch.absent()
        );

        UserAccount updated = account.updateProfile(cmd, UPDATED_AT);

        assertThat(updated.id()).isEqualTo(account.id());
        assertThat(updated.email()).isEqualTo(account.email());
        assertThat(updated.passwordHash()).isEqualTo(account.passwordHash());
        assertThat(updated.name()).isEqualTo("Lucía M. Paredes");
        assertThat(updated.timezone()).isEqualTo("America/Bogota");
        assertThat(updated.dateFormat()).isEqualTo("SHORT");
        assertThat(updated.educationLevel()).isEqualTo("UNIVERSIDAD");
        assertThat(updated.defaultReminderMinutes()).isEqualTo(60);
        assertThat(updated.createdAt()).isEqualTo(CREATED_AT);
        assertThat(updated.updatedAt()).isEqualTo(UPDATED_AT);
    }

    @Test
    void clearsNullableFieldsWhenExplicitNullProvided() {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.of(null),
                FieldPatch.of(null)
        );

        UserAccount updated = account.updateProfile(cmd, UPDATED_AT);

        assertThat(updated.educationLevel()).isNull();
        assertThat(updated.defaultReminderMinutes()).isNull();
        assertThat(updated.name()).isEqualTo("Lucía Paredes");
        assertThat(updated.timezone()).isEqualTo("America/Lima");
        assertThat(updated.dateFormat()).isEqualTo("WEEKDAY_LONG");
    }

    @Test
    void setsValidEducationLevelAndReminderMinutes() {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.of("ISO"),
                FieldPatch.of("MAESTRIA"),
                FieldPatch.of(1440)
        );

        UserAccount updated = account.updateProfile(cmd, UPDATED_AT);

        assertThat(updated.dateFormat()).isEqualTo("ISO");
        assertThat(updated.educationLevel()).isEqualTo("MAESTRIA");
        assertThat(updated.defaultReminderMinutes()).isEqualTo(1440);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   "})
    void rejectsBlankName(String invalidName) {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.of(invalidName),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent()
        );

        assertThatThrownBy(() -> account.updateProfile(cmd, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre es obligatorio");
    }

    @Test
    void rejectsNullNameWhenProvided() {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.of(null),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent()
        );

        assertThatThrownBy(() -> account.updateProfile(cmd, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre es obligatorio");
    }

    @Test
    void rejectsNameLongerThanMaxLength() {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.of("a".repeat(UserAccount.MAX_NAME_LENGTH + 1)),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent()
        );

        assertThatThrownBy(() -> account.updateProfile(cmd, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre no puede superar los 100 caracteres");
    }

    @ParameterizedTest
    @ValueSource(strings = {"Mars/Olympus", "+05:00", "GMT-5", "America/Not_A_City"})
    void rejectsInvalidIanaTimezones(String invalidTimezone) {
        assertThatThrownBy(() -> UserAccount.validateTimezone(invalidTimezone))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("zona horaria no es válida");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   "})
    void rejectsBlankTimezone(String invalidTimezone) {
        assertThatThrownBy(() -> UserAccount.validateTimezone(invalidTimezone))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("La zona horaria es obligatoria");
    }

    @Test
    void rejectsNullTimezone() {
        assertThatThrownBy(() -> UserAccount.validateTimezone(null))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("La zona horaria es obligatoria");
    }

    @ParameterizedTest
    @ValueSource(ints = {-1, UserAccount.MAX_DEFAULT_REMINDER_MINUTES + 1})
    void rejectsOutOfRangeReminderMinutes(int minutes) {
        UserAccount account = baseAccount();
        UpdateUserProfileCommand cmd = new UpdateUserProfileCommand(
                account.id(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.absent(),
                FieldPatch.of(minutes)
        );

        assertThatThrownBy(() -> account.updateProfile(cmd, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessageContaining("40320 minutos");
    }

    @Test
    void parsesValidAndRejectsInvalidDateFormats() {
        assertThat(DateFormatPreference.fromCode("WEEKDAY_LONG")).isEqualTo(DateFormatPreference.WEEKDAY_LONG);
        assertThat(DateFormatPreference.fromCode("WEEKDAY_SHORT")).isEqualTo(DateFormatPreference.WEEKDAY_SHORT);
        assertThat(DateFormatPreference.fromCode("MEDIUM")).isEqualTo(DateFormatPreference.MEDIUM);
        assertThat(DateFormatPreference.fromCode("SHORT")).isEqualTo(DateFormatPreference.SHORT);
        assertThat(DateFormatPreference.fromCode("ISO")).isEqualTo(DateFormatPreference.ISO);

        assertThatThrownBy(() -> DateFormatPreference.fromCode("CUSTOM"))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El formato de fecha no es válido");
        assertThatThrownBy(() -> DateFormatPreference.fromCode("   "))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El formato de fecha no es válido");
        assertThatThrownBy(() -> DateFormatPreference.fromCode(null))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El formato de fecha no es válido");
    }

    @Test
    void parsesValidAndRejectsInvalidEducationLevels() {
        assertThat(EducationLevel.fromCode("UNIVERSIDAD")).isEqualTo(EducationLevel.UNIVERSIDAD);
        assertThat(EducationLevel.fromCode("INSTITUTO")).isEqualTo(EducationLevel.INSTITUTO);
        assertThat(EducationLevel.fromCode("MAESTRIA")).isEqualTo(EducationLevel.MAESTRIA);
        assertThat(EducationLevel.fromCode("DOCTORADO")).isEqualTo(EducationLevel.DOCTORADO);
        assertThat(EducationLevel.fromCode("OTRO")).isEqualTo(EducationLevel.OTRO);

        assertThatThrownBy(() -> EducationLevel.fromCode("PRIMARIA"))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nivel educativo no es válido");
        assertThatThrownBy(() -> EducationLevel.fromCode("   "))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nivel educativo no es válido");
        assertThatThrownBy(() -> EducationLevel.fromCode(null))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nivel educativo no es válido");
    }
}
