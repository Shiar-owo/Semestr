package com.semestr.backend.user.infrastructure.adapter.in.web;

import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.infrastructure.security.CurrentUserId;
import com.semestr.backend.user.domain.model.GeneratedCalendarToken;
import com.semestr.backend.user.domain.port.in.GenerateCalendarTokenUseCase;
import com.semestr.backend.user.domain.port.in.RevokeCalendarTokenUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me/calendar-token")
@Tag(name = "Usuario", description = "Perfil y ajustes del usuario autenticado")
public class UserCalendarTokenController {

    private final GenerateCalendarTokenUseCase generateCalendarTokenUseCase;
    private final RevokeCalendarTokenUseCase revokeCalendarTokenUseCase;

    public UserCalendarTokenController(
            GenerateCalendarTokenUseCase generateCalendarTokenUseCase,
            RevokeCalendarTokenUseCase revokeCalendarTokenUseCase
    ) {
        this.generateCalendarTokenUseCase = generateCalendarTokenUseCase;
        this.revokeCalendarTokenUseCase = revokeCalendarTokenUseCase;
    }

    @PostMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Generar o regenerar enlace ICS privado",
            description = "Genera un token aleatorio de 256 bits (>= 128 bits, RNF-21), guarda únicamente su hash SHA-256 e invalida de inmediato cualquier enlace anterior (RN-12, CA-13). El token en texto plano se devuelve una sola vez."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Token generado correctamente"),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Usuario no encontrado o eliminado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<CalendarTokenResponse> generateOrRegenerate(@CurrentUserId UUID userId) {
        GeneratedCalendarToken generated = generateCalendarTokenUseCase.generateOrRegenerate(userId);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(CalendarTokenResponse.from(generated));
    }

    @DeleteMapping
    @Operation(
            summary = "Revocar enlace ICS privado",
            description = "Elimina el hash del token ICS del usuario e invalida el enlace inmediatamente (RN-12, CA-13). Operación idempotente."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Enlace ICS revocado"),
            @ApiResponse(
                    responseCode = "401",
                    description = "No autenticado o token inválido",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Usuario no encontrado o eliminado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<Void> revoke(@CurrentUserId UUID userId) {
        revokeCalendarTokenUseCase.revoke(userId);
        return ResponseEntity.noContent().build();
    }
}
