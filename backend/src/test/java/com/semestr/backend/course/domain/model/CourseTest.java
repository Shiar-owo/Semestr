package com.semestr.backend.course.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.FieldPatch;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CourseTest {

    private static final UUID COURSE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID USER_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final Instant CREATED_AT = Instant.parse("2026-12-20T12:00:00Z");
    private static final Instant UPDATED_AT = Instant.parse("2026-12-22T16:00:00Z");

    @Test
    void createsCourseTrimmingFieldsUppercasingColorAndDefaultingOptionalValues() {
        Course created = Course.create(
                COURSE_ID,
                USER_ID,
                "  Cálculo II  ",
                "  MAT-201 ",
                "  Dr. Juan Pérez  ",
                " 2026-II ",
                "  Cálculo multivariable  ",
                "#3b82f6",
                CREATED_AT
        );

        assertThat(created.id()).isEqualTo(COURSE_ID);
        assertThat(created.userId()).isEqualTo(USER_ID);
        assertThat(created.name()).isEqualTo("Cálculo II");
        assertThat(created.code()).isEqualTo("MAT-201");
        assertThat(created.professor()).isEqualTo("Dr. Juan Pérez");
        assertThat(created.period()).isEqualTo("2026-II");
        assertThat(created.description()).isEqualTo("Cálculo multivariable");
        assertThat(created.color()).isEqualTo("#3B82F6");
        assertThat(created.archived()).isFalse();
        assertThat(created.createdAt()).isEqualTo(CREATED_AT);
        assertThat(created.updatedAt()).isEqualTo(CREATED_AT);
        assertThat(created.deletedAt()).isNull();
    }

    @Test
    void createsCourseWithDefaultColorAndNullForBlankOptionals() {
        Course created = Course.create(
                COURSE_ID,
                USER_ID,
                "Física I",
                "   ",
                null,
                "",
                "   ",
                null,
                CREATED_AT
        );

        assertThat(created.code()).isNull();
        assertThat(created.professor()).isNull();
        assertThat(created.period()).isNull();
        assertThat(created.description()).isNull();
        assertThat(created.color()).isEqualTo(Course.DEFAULT_COLOR);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   "})
    void rejectsBlankName(String invalidName) {
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, invalidName, null, null, null, null, null, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre del curso es obligatorio");
    }

    @Test
    void rejectsOverlongFields() {
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, "a".repeat(121), null, null, null, null, null, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre del curso no puede superar los 120 caracteres");
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, "Curso", "c".repeat(31), null, null, null, null, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El código del curso no puede superar los 30 caracteres");
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, "Curso", null, "p".repeat(121), null, null, null, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre del profesor no puede superar los 120 caracteres");
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, "Curso", null, null, "x".repeat(31), null, null, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El período no puede superar los 30 caracteres");
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, "Curso", null, null, null, "d".repeat(1001), null, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("La descripción del curso no puede superar los 1000 caracteres");
    }

    @ParameterizedTest
    @ValueSource(strings = {"blue", "#FFF", "#12345G", "123456", "#1234567"})
    void rejectsInvalidHexColors(String invalidColor) {
        assertThatThrownBy(() -> Course.create(COURSE_ID, USER_ID, "Curso", null, null, null, null, invalidColor, CREATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El color debe tener formato hexadecimal #RRGGBB");
    }

    @Test
    void updatesOnlyProvidedFieldsAndClearsOptionalFieldsOnNullOrBlank() {
        Course course = Course.create(
                COURSE_ID,
                USER_ID,
                "Álgebra Lineal",
                "MAT-102",
                "Prof. García",
                "2026-I",
                "Espacios vectoriales y matrices",
                "#2563EB",
                CREATED_AT
        );

        Course partial = course.update(new UpdateCourseCommand(
                COURSE_ID,
                USER_ID,
                FieldPatch.of("  Álgebra Avanzada "),
                FieldPatch.absent(),
                FieldPatch.of(null),
                FieldPatch.of("   "),
                FieldPatch.absent(),
                FieldPatch.of("#059669"),
                FieldPatch.absent()
        ), UPDATED_AT);

        assertThat(partial.name()).isEqualTo("Álgebra Avanzada");
        assertThat(partial.code()).isEqualTo("MAT-102");
        assertThat(partial.professor()).isNull();
        assertThat(partial.period()).isNull();
        assertThat(partial.description()).isEqualTo("Espacios vectoriales y matrices");
        assertThat(partial.color()).isEqualTo("#059669");
        assertThat(partial.archived()).isFalse();
        assertThat(partial.createdAt()).isEqualTo(CREATED_AT);
        assertThat(partial.updatedAt()).isEqualTo(UPDATED_AT);

        Course clearedDescription = partial.update(new UpdateCourseCommand(
                COURSE_ID,
                USER_ID,
                null,
                null,
                null,
                null,
                FieldPatch.of(null),
                null,
                FieldPatch.of(true)
        ), UPDATED_AT);
        assertThat(clearedDescription.description()).isNull();
        assertThat(clearedDescription.archived()).isTrue();

        Course restored = clearedDescription.update(new UpdateCourseCommand(
                COURSE_ID,
                USER_ID,
                null,
                null,
                null,
                null,
                null,
                null,
                FieldPatch.of(false)
        ), UPDATED_AT);
        assertThat(restored.archived()).isFalse();
    }

    @Test
    void rejectsNullOrBlankNameAndColorAndArchivedOnUpdate() {
        Course course = Course.create(COURSE_ID, USER_ID, "Historia", null, null, null, null, "#2563EB", CREATED_AT);

        UpdateCourseCommand nullName = new UpdateCourseCommand(
                COURSE_ID, USER_ID, FieldPatch.of(null), null, null, null, null, null, null
        );
        UpdateCourseCommand blankColor = new UpdateCourseCommand(
                COURSE_ID, USER_ID, null, null, null, null, null, FieldPatch.of("   "), null
        );
        UpdateCourseCommand nullColor = new UpdateCourseCommand(
                COURSE_ID, USER_ID, null, null, null, null, null, FieldPatch.of(null), null
        );
        UpdateCourseCommand nullArchived = new UpdateCourseCommand(
                COURSE_ID, USER_ID, null, null, null, null, null, null, FieldPatch.of(null)
        );

        assertThatThrownBy(() -> course.update(nullName, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El nombre del curso es obligatorio");
        assertThatThrownBy(() -> course.update(blankColor, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El color debe tener formato hexadecimal #RRGGBB");
        assertThatThrownBy(() -> course.update(nullColor, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El color debe tener formato hexadecimal #RRGGBB");
        assertThatThrownBy(() -> course.update(nullArchived, UPDATED_AT))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("El estado archivado no puede ser nulo");
    }

    @Test
    void softDeleteMarksDeletedAtAndUpdatedAt() {
        Course course = Course.create(COURSE_ID, USER_ID, "Historia", null, null, null, null, null, CREATED_AT);

        Course deleted = course.softDelete(UPDATED_AT);

        assertThat(deleted.deletedAt()).isEqualTo(UPDATED_AT);
        assertThat(deleted.updatedAt()).isEqualTo(UPDATED_AT);
        assertThat(deleted.createdAt()).isEqualTo(CREATED_AT);
    }
}
