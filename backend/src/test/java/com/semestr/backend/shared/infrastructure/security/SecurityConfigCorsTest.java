package com.semestr.backend.shared.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

class SecurityConfigCorsTest {

    private final SecurityConfig securityConfig = new SecurityConfig();

    @Test
    void normalizesTrailingSlashesAndWhitespaceAndSupportsVercelPreviewPatterns() {
        CorsConfigurationSource source = securityConfig.corsConfigurationSource(List.of(
                " https://semestr-web.vercel.app/ ",
                "https://semestr-*-shiar-owo-s-projects.vercel.app/",
                "http://localhost:5173",
                " "
        ));

        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/api/v1/auth/login");
        CorsConfiguration config = source.getCorsConfiguration(request);

        assertThat(config).isNotNull();
        assertThat(config.getAllowedOriginPatterns()).containsExactly(
                "https://semestr-web.vercel.app",
                "https://semestr-*-shiar-owo-s-projects.vercel.app",
                "http://localhost:5173"
        );
        assertThat(config.checkOrigin("https://semestr-i8u21u5nv-shiar-owo-s-projects.vercel.app"))
                .isEqualTo("https://semestr-i8u21u5nv-shiar-owo-s-projects.vercel.app");
        assertThat(config.checkOrigin("https://semestr-web.vercel.app"))
                .isEqualTo("https://semestr-web.vercel.app");
        assertThat(config.checkOrigin("https://evil.example.com")).isNull();
        assertThat(config.checkOrigin("https://semestr-evil.vercel.app")).isNull();
        assertThat(config.getAllowedHeaders()).contains(
                "Authorization",
                "Content-Type",
                "X-Request-Id",
                "X-Semestr-Retry"
        );
    }
}
