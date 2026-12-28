package com.semestr.backend.activity.infrastructure.adapter.in.web;

import com.semestr.backend.activity.domain.model.ActivityFilterQuery;
import com.semestr.backend.activity.domain.model.ActivityPageView;
import com.semestr.backend.activity.domain.model.ActivityPriority;
import com.semestr.backend.activity.domain.model.ActivityStatus;
import com.semestr.backend.activity.domain.model.ActivityType;
import com.semestr.backend.activity.domain.model.ActivityView;
import com.semestr.backend.activity.domain.port.in.CompleteActivityUseCase;
import com.semestr.backend.activity.domain.port.in.CreateActivityUseCase;
import com.semestr.backend.activity.domain.port.in.DeleteActivityUseCase;
import com.semestr.backend.activity.domain.port.in.GetActivityUseCase;
import com.semestr.backend.activity.domain.port.in.GetTodayActivitiesUseCase;
import com.semestr.backend.activity.domain.port.in.ListActivitiesUseCase;
import com.semestr.backend.activity.domain.port.in.ReopenActivityUseCase;
import com.semestr.backend.activity.domain.port.in.UpdateActivityUseCase;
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
import java.time.Instant;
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
@RequestMapping("/api/v1/activities")
@Tag(name = "Actividades", description = "Gestión de actividades académicas propias del estudiante")
public class ActivityController {

    private final CreateActivityUseCase createActivityUseCase;
    private final GetActivityUseCase getActivityUseCase;
    private final GetTodayActivitiesUseCase getTodayActivitiesUseCase;
    private final ListActivitiesUseCase listActivitiesUseCase;
    private final UpdateActivityUseCase updateActivityUseCase;
    private final DeleteActivityUseCase deleteActivityUseCase;
    private final CompleteActivityUseCase completeActivityUseCase;
    private final ReopenActivityUseCase reopenActivityUseCase;

    public ActivityController(
            CreateActivityUseCase createActivityUseCase,
            GetActivityUseCase getActivityUseCase,
            GetTodayActivitiesUseCase getTodayActivitiesUseCase,
            ListActivitiesUseCase listActivitiesUseCase,
            UpdateActivityUseCase updateActivityUseCase,
            DeleteActivityUseCase deleteActivityUseCase,
            CompleteActivityUseCase completeActivityUseCase,
            ReopenActivityUseCase reopenActivityUseCase
    ) {
        this.createActivityUseCase = createActivityUseCase;
        this.getActivityUseCase = getActivityUseCase;
        this.getTodayActivitiesUseCase = getTodayActivitiesUseCase;
        this.listActivitiesUseCase = listActivitiesUseCase;
        this.updateActivityUseCase = updateActivityUseCase;
        this.deleteActivityUseCase = deleteActivityUseCase;
        this.completeActivityUseCase = completeActivityUseCase;
        this.reopenActivityUseCase = reopenActivityUseCase;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Listar actividades propias",
            description = "Devuelve una página de las actividades activas del usuario autenticado. Todos los filtros son opcionales y, si se omiten, no restringen resultados (§8). Cuando se envían 'from' y/o 'to', incluye cualquier actividad que se solape con el rango (COALESCE(endDate, dueDate) >= from AND dueDate <= to), cubriendo eventos puntuales, todo el día y rangos multi-día (CA-05)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Página de actividades obtenida correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Parámetros de filtro, ordenamiento o paginación inválidos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<PagedActivitiesResponse> listActivities(
            @CurrentUserId UUID userId,
            @Parameter(description = "Filtrar por estado (PENDIENTE o COMPLETADA). Si se omite devuelve todas.")
            @RequestParam(name = "status", required = false) ActivityStatus status,
            @Parameter(description = "Filtrar por estado calculado de atraso (true/false)")
            @RequestParam(name = "overdue", required = false) Boolean overdue,
            @Parameter(description = "Filtrar por UUID de curso")
            @RequestParam(name = "course_id", required = false) UUID courseId,
            @Parameter(description = "Filtrar por tipo de actividad")
            @RequestParam(name = "type", required = false) ActivityType type,
            @Parameter(description = "Filtrar por prioridad")
            @RequestParam(name = "priority", required = false) ActivityPriority priority,
            @Parameter(description = "Inicio del rango UTC (ISO-8601). Incluye actividades cuya fecha efectiva de fin (COALESCE(endDate, dueDate)) sea >= from.")
            @RequestParam(name = "from", required = false) Instant from,
            @Parameter(description = "Fin del rango UTC (ISO-8601). Incluye actividades cuya fecha de entrega/inicio (dueDate) sea <= to.")
            @RequestParam(name = "to", required = false) Instant to,
            @Parameter(description = "Búsqueda case-insensitive en título y descripción")
            @RequestParam(name = "q", required = false) String q,
            @Parameter(description = "Incluir actividades de cursos archivados. Si se omite devuelve todas (§8); false excluye cursos archivados (CA-06).")
            @RequestParam(name = "include_archived_courses", required = false) Boolean includeArchivedCourses,
            @Parameter(description = "Número de página (0-based)")
            @RequestParam(name = "page", defaultValue = "0") int page,
            @Parameter(description = "Tamaño de página (1-100)")
            @RequestParam(name = "size", defaultValue = "20") int size,
            @Parameter(description = "Ordenamiento permitido: dueDate, endDate, createdAt, updatedAt, completedAt, title, priority (ej. dueDate,desc)")
            @RequestParam(name = "sort", required = false) String sort
    ) {
        ActivityFilterQuery query = new ActivityFilterQuery(
                status,
                overdue,
                courseId,
                type,
                priority,
                from,
                to,
                q,
                includeArchivedCourses,
                page,
                size,
                sort
        );
        ActivityPageView result = listActivitiesUseCase.listActivities(userId, query);
        return ResponseEntity.ok(PagedActivitiesResponse.from(result));
    }

    @PostMapping(
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Crear una actividad",
            description = "Crea una actividad académica asociada al usuario autenticado. Soporta captura rápida (ACT-10) enviando solo title y dueDate: aplica type=TAREA, priority=MEDIA, allDay=false y courseId=null. Permite UUID opcional generado por el cliente."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Actividad creada correctamente"),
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
                    responseCode = "404",
                    description = "El curso asociado no existe o no pertenece al usuario",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El identificador de la actividad ya existe",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<ActivityResponse> createActivity(
            @CurrentUserId UUID userId,
            @Valid @RequestBody CreateActivityRequest request
    ) {
        ActivityView created = createActivityUseCase.createActivity(request.toCommand(userId));
        URI location = URI.create("/api/v1/activities/" + created.activity().id());
        return ResponseEntity.created(location).body(ActivityResponse.from(created));
    }

    @GetMapping(path = "/today", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Obtener vista Hoy y resumen semanal",
            description = "Devuelve las actividades atrasadas (RN-04), las actividades pendientes de hoy y las métricas de resumen semanal (VIS-08, VIS-09) calculadas según la zona horaria IANA del usuario (RNF-15)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Vista Hoy obtenida correctamente"),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<TodayActivitiesResponse> getTodayActivities(
            @CurrentUserId UUID userId,
            @Parameter(description = "Incluir actividades de cursos archivados (por defecto false, coherente con la agenda)")
            @RequestParam(name = "include_archived_courses", defaultValue = "false") boolean includeArchivedCourses
    ) {
        return ResponseEntity.ok(
                TodayActivitiesResponse.from(
                        getTodayActivitiesUseCase.getTodayActivities(userId, includeArchivedCourses)
                )
        );
    }

    @GetMapping(path = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Obtener detalle de una actividad",
            description = "Devuelve la actividad solicitada si pertenece al usuario autenticado."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Actividad encontrada"),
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
                    description = "Actividad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<ActivityResponse> getActivity(
            @CurrentUserId UUID userId,
            @PathVariable UUID id
    ) {
        ActivityView activity = getActivityUseCase.getActivity(userId, id);
        return ResponseEntity.ok(ActivityResponse.from(activity));
    }

    @PatchMapping(
            path = "/{id}",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Actualizar una actividad",
            description = "Actualiza parcialmente los campos proporcionados. Enviar null en courseId, description, endDate o remindBeforeMinutes limpia el valor."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Actividad actualizada correctamente"),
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
                    description = "Actividad o curso asociado no encontrado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<ActivityResponse> updateActivity(
            @CurrentUserId UUID userId,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateActivityRequest request
    ) {
        ActivityView updated = updateActivityUseCase.updateActivity(request.toCommand(id, userId));
        return ResponseEntity.ok(ActivityResponse.from(updated));
    }

    @DeleteMapping("/{id}")
    @Operation(
            summary = "Eliminar una actividad",
            description = "Elimina lógicamente (soft delete) la actividad si pertenece al usuario autenticado."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Actividad eliminada correctamente"),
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
                    description = "Actividad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<Void> deleteActivity(
            @CurrentUserId UUID userId,
            @PathVariable UUID id
    ) {
        deleteActivityUseCase.deleteActivity(userId, id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/{id}/complete", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Marcar actividad como completada",
            description = "Pasa la actividad a estado COMPLETADA y registra completedAt (RN-05). Operación idempotente."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Actividad completada"),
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
                    description = "Actividad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<ActivityResponse> completeActivity(
            @CurrentUserId UUID userId,
            @PathVariable UUID id
    ) {
        ActivityView completed = completeActivityUseCase.completeActivity(userId, id);
        return ResponseEntity.ok(ActivityResponse.from(completed));
    }

    @PostMapping(path = "/{id}/reopen", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Reabrir actividad completada",
            description = "Vuelve la actividad a estado PENDIENTE y limpia completedAt sin alterar dueDate (RN-07). Si ya venció, overdue se recalcula como true."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Actividad reabierta"),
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
                    description = "Actividad no encontrada",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<ActivityResponse> reopenActivity(
            @CurrentUserId UUID userId,
            @PathVariable UUID id
    ) {
        ActivityView reopened = reopenActivityUseCase.reopenActivity(userId, id);
        return ResponseEntity.ok(ActivityResponse.from(reopened));
    }
}
