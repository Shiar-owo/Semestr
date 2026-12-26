package com.semestr.backend.auth.infrastructure.adapter.in.web;

import com.semestr.backend.auth.domain.model.AuthSessionResult;
import com.semestr.backend.auth.domain.model.LoginCommand;
import com.semestr.backend.auth.domain.model.LogoutCommand;
import com.semestr.backend.auth.domain.model.RefreshSessionCommand;
import com.semestr.backend.auth.domain.model.RegisterCommand;
import com.semestr.backend.auth.domain.model.RegisteredUserResult;
import com.semestr.backend.auth.domain.port.in.LoginUseCase;
import com.semestr.backend.auth.domain.port.in.LogoutUseCase;
import com.semestr.backend.auth.domain.port.in.RefreshSessionUseCase;
import com.semestr.backend.auth.domain.port.in.RegisterUserUseCase;
import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.infrastructure.web.ClientIpResolver;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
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
    private final LoginUseCase loginUseCase;
    private final RefreshSessionUseCase refreshSessionUseCase;
    private final LogoutUseCase logoutUseCase;
    private final ClientIpResolver clientIpResolver;

    public AuthController(
            RegisterUserUseCase registerUserUseCase,
            LoginUseCase loginUseCase,
            RefreshSessionUseCase refreshSessionUseCase,
            LogoutUseCase logoutUseCase,
            ClientIpResolver clientIpResolver
    ) {
        this.registerUserUseCase = registerUserUseCase;
        this.loginUseCase = loginUseCase;
        this.refreshSessionUseCase = refreshSessionUseCase;
        this.logoutUseCase = logoutUseCase;
        this.clientIpResolver = clientIpResolver;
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
                created.dateFormat(),
                created.educationLevel(),
                created.defaultReminderMinutes(),
                created.createdAt()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    @Operation(
            summary = "Iniciar sesión con correo y contraseña",
            description = "Devuelve un access token JWT (~15 min) y un refresh token rotativo."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Inicio de sesión exitoso"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "Correo o contraseña incorrectos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "429",
                    description = "Demasiados intentos fallidos de inicio de sesión",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<AuthSessionResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        AuthSessionResult session = loginUseCase.login(new LoginCommand(
                request.email(),
                request.password(),
                clientIpResolver.resolve(httpRequest)
        ));
        return ResponseEntity.ok(toResponse(session));
    }

    @PostMapping("/refresh")
    @Operation(
            summary = "Renovar access token usando refresh token rotativo",
            description = "Emite un nuevo par access/refresh token y revoca el refresh token anterior."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sesión renovada"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "Refresh token inválido, expirado o revocado",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<AuthSessionResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        AuthSessionResult session = refreshSessionUseCase.refresh(new RefreshSessionCommand(request.refreshToken()));
        return ResponseEntity.ok(toResponse(session));
    }

    @PostMapping("/logout")
    @Operation(
            summary = "Cerrar sesión",
            description = "Revoca el refresh token activo para impedir su reutilización."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Sesión cerrada correctamente"),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos",
                    content = @Content(schema = @Schema(implementation = ApiErrorResponse.class))
            )
    })
    public ResponseEntity<Void> logout(@Valid @RequestBody LogoutRequest request) {
        logoutUseCase.logout(new LogoutCommand(request.refreshToken()));
        return ResponseEntity.noContent().build();
    }

    private static AuthSessionResponse toResponse(AuthSessionResult session) {
        return new AuthSessionResponse(
                session.accessToken(),
                session.tokenType(),
                session.expiresInSeconds(),
                session.refreshToken(),
                new AuthUserResponse(
                        session.user().id(),
                        session.user().name(),
                        session.user().email(),
                        session.user().timezone(),
                        session.user().dateFormat(),
                        session.user().educationLevel(),
                        session.user().defaultReminderMinutes()
                )
        );
    }
}
