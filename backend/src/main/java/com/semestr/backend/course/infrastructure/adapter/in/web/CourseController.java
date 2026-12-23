package com.semestr.backend.course.infrastructure.adapter.in.web;

import com.semestr.backend.course.api.CourseActivityDeletionAction;
import com.semestr.backend.course.domain.model.Course;
import com.semestr.backend.course.domain.port.in.CreateCourseUseCase;
import com.semestr.backend.course.domain.port.in.DeleteCourseUseCase;
import com.semestr.backend.course.domain.port.in.GetCourseUseCase;
import com.semestr.backend.course.domain.port.in.ListCoursesUseCase;
import com.semestr.backend.course.domain.port.in.UpdateCourseUseCase;
import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.infrastructure.security.CurrentUserId;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/courses")
@Tag(name = "Cursos", description = "Gestión de cursos propios del estudiante")
public class CourseController {

    private final CreateCourseUseCase createCourseUseCase;
    private final ListCoursesUseCase listCoursesUseCase;
    private final GetCourseUseCase getCourseUseCase;
    private final UpdateCourseUseCase updateCourseUseCase;
    private final DeleteCourseUseCase deleteCourseUseCase;

    public CourseController(
            CreateCourseUseCase createCourseUseCase,
            ListCoursesUseCase listCoursesUseCase,
            GetCourseUseCase getCourseUseCase,
            UpdateCourseUseCase updateCourseUseCase,
            DeleteCourseUseCase deleteCourseUseCase
    ) {
        this.createCourseUseCase = createCourseUseCase;
        this.listCoursesUseCase = listCoursesUseCase;
        this.getCourseUseCase = getCourseUseCase;
        this.updateCourseUseCase = updateCourseUseCase;
        this.deleteCourseUseCase = deleteCourseUseCase;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Listar cursos propios",
            description = "Devuelve los cursos activos del usuario autenticado. Permite filtrar opcionalmente por ?archived=true/false."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista de cursos obtenida correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Parámetro archived inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<List<CourseResponse>> listCourses(
            @CurrentUserId UUID userId,
            @Parameter(description = "Filtrar por cursos archivados (true/false). Si se omite devuelve todos.")
            @RequestParam(name = "archived", required = false) Boolean archived
    ) {
        List<CourseResponse> courses = listCoursesUseCase.listCourses(userId, archived).stream()
                .map(CourseResponse::from)
                .toList();
        return ResponseEntity.ok(courses);
    }

    @PostMapping(
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Crear un curso",
            description = "Crea un curso asociado al usuario autenticado. Permite UUID opcional generado por el cliente."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Curso creado correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El identificador del curso ya existe",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<CourseResponse> createCourse(
            @CurrentUserId UUID userId,
            @Valid @RequestBody CreateCourseRequest request
    ) {
        Course created = createCourseUseCase.createCourse(request.toCommand(userId));
        URI location = URI.create("/api/v1/courses/" + created.id());
        return ResponseEntity.created(location).body(CourseResponse.from(created));
    }

    @GetMapping(path = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Obtener detalle de un curso",
            description = "Devuelve el curso solicitado si pertenece al usuario autenticado."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Curso encontrado"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Identificador inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Curso no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<CourseResponse> getCourse(
            @CurrentUserId UUID userId,
            @PathVariable UUID id
    ) {
        Course course = getCourseUseCase.getCourse(userId, id);
        return ResponseEntity.ok(CourseResponse.from(course));
    }

    @PatchMapping(
            path = "/{id}",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Actualizar un curso",
            description = "Actualiza parcialmente nombre, código, profesor, período informativo o color hexadecimal."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Curso actualizado correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos o identificador inválidos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Curso no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<CourseResponse> updateCourse(
            @CurrentUserId UUID userId,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCourseRequest request
    ) {
        Course updated = updateCourseUseCase.updateCourse(request.toCommand(id, userId));
        return ResponseEntity.ok(CourseResponse.from(updated));
    }

    @DeleteMapping("/{id}")
    @Operation(
            summary = "Eliminar un curso",
            description = "Elimina lógicamente (soft delete) el curso y publica un evento para desvincular (UNLINK) o eliminar (DELETE) sus actividades. Si el curso tiene actividades activas, activityAction es obligatorio."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Curso eliminado correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Identificador/parámetro inválido o falta activityAction cuando el curso tiene actividades",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Curso no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<Void> deleteCourse(
            @CurrentUserId UUID userId,
            @PathVariable UUID id,
            @Parameter(description = "Acción sobre actividades asociadas (UNLINK o DELETE). Obligatorio si el curso tiene actividades activas.")
            @RequestParam(name = "activityAction", required = false) CourseActivityDeletionAction activityAction
    ) {
        deleteCourseUseCase.deleteCourse(userId, id, activityAction);
        return ResponseEntity.noContent().build();
    }
}
