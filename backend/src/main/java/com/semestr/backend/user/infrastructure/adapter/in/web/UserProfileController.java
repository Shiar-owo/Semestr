package com.semestr.backend.user.infrastructure.adapter.in.web;

import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.infrastructure.security.CurrentUserId;
import com.semestr.backend.user.domain.model.UserProfile;
import com.semestr.backend.user.domain.port.in.GetUserProfileUseCase;
import com.semestr.backend.user.domain.port.in.UpdateUserProfileUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
@Tag(name = "Usuario", description = "Perfil y ajustes del usuario autenticado")
public class UserProfileController {

    private final GetUserProfileUseCase getUserProfileUseCase;
    private final UpdateUserProfileUseCase updateUserProfileUseCase;

    public UserProfileController(
            GetUserProfileUseCase getUserProfileUseCase,
            UpdateUserProfileUseCase updateUserProfileUseCase
    ) {
        this.getUserProfileUseCase = getUserProfileUseCase;
        this.updateUserProfileUseCase = updateUserProfileUseCase;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Obtener perfil del usuario autenticado",
            description = "Devuelve nombre, correo, zona horaria IANA, formato de fecha, nivel educativo y recordatorio por defecto."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Perfil obtenido correctamente"),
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
    public ResponseEntity<UserProfileResponse> getProfile(@CurrentUserId UUID userId) {
        UserProfile profile = getUserProfileUseCase.getProfile(userId);
        return ResponseEntity.ok(UserProfileResponse.from(profile));
    }

    @PatchMapping(
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Actualizar perfil del usuario autenticado",
            description = "Actualiza de forma parcial nombre, zona horaria IANA, formato de fecha, nivel educativo (nullable) y recordatorio por defecto (nullable). Los campos omitidos no se modifican."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Perfil actualizado correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos o zona horaria IANA no válida",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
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
    public ResponseEntity<UserProfileResponse> updateProfile(
            @CurrentUserId UUID userId,
            @Valid @RequestBody UpdateUserProfileRequest request
    ) {
        UserProfile updated = updateUserProfileUseCase.updateProfile(request.toCommand(userId));
        return ResponseEntity.ok(UserProfileResponse.from(updated));
    }
}
