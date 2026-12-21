package com.semestr.backend.auth.infrastructure.adapter.in.web;

import com.semestr.backend.auth.domain.model.RegisterCommand;
import com.semestr.backend.auth.domain.model.RegisteredUserResult;
import com.semestr.backend.auth.domain.port.in.RegisterUserUseCase;
import com.semestr.backend.shared.api.ApiErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Registro y gestión de sesión")
public class AuthController {

    private final RegisterUserUseCase registerUserUseCase;

    public AuthController(RegisterUserUseCase registerUserUseCase) {
        this.registerUserUseCase = registerUserUseCase;
    }

    @PostMapping("/register")
    @Operation(
            summary = "Registrar una nueva cuenta de estudiante",
            description = "Crea una cuenta con contraseña hasheada, zona horaria por defecto America/Lima y validación de términos y edad mínima (18 años)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Cuenta creada correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos o términos/edad mínima no aceptados",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "El correo ya está registrado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        RegisteredUserResult created = registerUserUseCase.register(new RegisterCommand(
                request.name(),
                request.email(),
                request.password(),
                Boolean.TRUE.equals(request.termsAccepted()),
                Boolean.TRUE.equals(request.minimumAgeConfirmed())
        ));

        RegisterResponse response = new RegisterResponse(
                created.id(),
                created.name(),
                created.email(),
                created.timezone(),
                created.educationLevel(),
                created.defaultReminderMinutes(),
                created.createdAt()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
