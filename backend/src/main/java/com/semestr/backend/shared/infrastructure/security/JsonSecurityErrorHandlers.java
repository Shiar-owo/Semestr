package com.semestr.backend.shared.infrastructure.security;

import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.infrastructure.web.LogPathSanitizer;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class JsonSecurityErrorHandlers {

    private static final Logger log = LoggerFactory.getLogger(JsonSecurityErrorHandlers.class);

    private final ObjectMapper objectMapper;
    private final Clock clock;

    public JsonSecurityErrorHandlers(ObjectMapper objectMapper, Clock clock) {
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    public AuthenticationEntryPoint authenticationEntryPoint() {
        return (request, response, authException) -> writeError(
                request,
                response,
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "No autenticado o token inválido"
        );
    }

    public AccessDeniedHandler accessDeniedHandler() {
        return (request, response, accessDeniedException) -> writeError(
                request,
                response,
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "No tienes permiso para acceder a este recurso"
        );
    }

    private void writeError(
            HttpServletRequest request,
            HttpServletResponse response,
            HttpStatus status,
            String errorCode,
            String message
    ) throws IOException {
        String safePath = LogPathSanitizer.sanitize(request.getRequestURI());
        log.warn("security_error status={} code={} path={}", status.value(), errorCode, safePath);
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        ApiErrorResponse payload = new ApiErrorResponse(
                Instant.now(clock),
                status.value(),
                errorCode,
                message,
                safePath
        );
        objectMapper.writeValue(response.getWriter(), payload);
    }
}
