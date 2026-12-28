package com.semestr.backend.shared.infrastructure.web;

import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.domain.BusinessRuleViolationException;
import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.shared.domain.TooManyRequestsException;
import com.semestr.backend.shared.domain.UnauthorizedException;
import io.sentry.Sentry;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.time.Clock;
import java.time.Instant;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final Clock clock;

    public GlobalExceptionHandler(Clock clock) {
        this.clock = clock;
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(
            ResourceNotFoundException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.NOT_FOUND, ex.getErrorCode(), ex.getMessage(), request);
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ApiErrorResponse> handleConflict(
            ConflictException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.CONFLICT, ex.getErrorCode(), ex.getMessage(), request);
    }

    @ExceptionHandler(BusinessRuleViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleBusinessRule(
            BusinessRuleViolationException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.BAD_REQUEST, ex.getErrorCode(), ex.getMessage(), request);
    }

    @ExceptionHandler(UnauthorizedException.class)
    public ResponseEntity<ApiErrorResponse> handleUnauthorized(
            UnauthorizedException ex,
            HttpServletRequest request
    ) {
        ResponseEntity.BodyBuilder responseBuilder = buildBuilder(
                HttpStatus.UNAUTHORIZED, ex.getErrorCode(), ex.getMessage(), request
        );
        if (ex.getRemainingAttempts() != null) {
            responseBuilder.header("X-RateLimit-Remaining", String.valueOf(ex.getRemainingAttempts()));
        }
        if (ex.getRetryAfterSeconds() != null) {
            responseBuilder.header("Retry-After", String.valueOf(ex.getRetryAfterSeconds()));
        }
        return responseBuilder.body(errorBody(HttpStatus.UNAUTHORIZED, ex.getErrorCode(), ex.getMessage(), request));
    }

    @ExceptionHandler(TooManyRequestsException.class)
    public ResponseEntity<ApiErrorResponse> handleTooManyRequests(
            TooManyRequestsException ex,
            HttpServletRequest request
    ) {
        ResponseEntity.BodyBuilder responseBuilder = buildBuilder(
                HttpStatus.TOO_MANY_REQUESTS, ex.getErrorCode(), ex.getMessage(), request
        );
        if (ex.getRetryAfterSeconds() != null) {
            responseBuilder.header("Retry-After", String.valueOf(ex.getRetryAfterSeconds()));
        }
        return responseBuilder.body(errorBody(HttpStatus.TOO_MANY_REQUESTS, ex.getErrorCode(), ex.getMessage(), request));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.joining("; "));
        if (message.isBlank()) {
            message = "Los datos enviados no son válidos";
        }
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, request);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
            ConstraintViolationException ex,
            HttpServletRequest request
    ) {
        String message = ex.getConstraintViolations().stream()
                .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                .collect(Collectors.joining("; "));
        if (message.isBlank()) {
            message = "Los parámetros enviados no son válidos";
        }
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, request);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthentication(
            AuthenticationException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "No autenticado o credenciales inválidas", request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(
            AccessDeniedException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.FORBIDDEN, "FORBIDDEN", "No tienes permiso para acceder a este recurso", request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleUnreadableMessage(
            HttpMessageNotReadableException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "El cuerpo de la solicitud no es válido", request);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex,
            HttpServletRequest request
    ) {
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "El parámetro enviado no es válido", request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(
            Exception ex,
            HttpServletRequest request
    ) {
        log.error(
                "Unexpected error on {} {}",
                request.getMethod(),
                LogPathSanitizer.sanitize(request.getRequestURI()),
                ex
        );
        Sentry.captureException(ex);
        return build(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_ERROR",
                "Ocurrió un error interno inesperado",
                request
        );
    }

    private ResponseEntity<ApiErrorResponse> build(
            HttpStatus status,
            String errorCode,
            String message,
            HttpServletRequest request
    ) {
        return buildBuilder(status, errorCode, message, request)
                .body(errorBody(status, errorCode, message, request));
    }

    private ResponseEntity.BodyBuilder buildBuilder(
            HttpStatus status,
            String errorCode,
            String message,
            HttpServletRequest request
    ) {
        if (status.is4xxClientError()) {
            log.warn(
                    "api_error status={} code={} path={}",
                    status.value(),
                    errorCode,
                    LogPathSanitizer.sanitize(request.getRequestURI())
            );
        }
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON);
    }

    private ApiErrorResponse errorBody(
            HttpStatus status,
            String errorCode,
            String message,
            HttpServletRequest request
    ) {
        return new ApiErrorResponse(
                Instant.now(clock),
                status.value(),
                errorCode,
                message,
                LogPathSanitizer.sanitize(request.getRequestURI())
        );
    }
}
