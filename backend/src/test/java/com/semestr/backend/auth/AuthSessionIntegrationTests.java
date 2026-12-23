package com.semestr.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.TestcontainersConfiguration;
import com.semestr.backend.shared.infrastructure.security.CurrentUserId;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@ExtendWith(OutputCaptureExtension.class)
@Import({TestcontainersConfiguration.class, AuthSessionIntegrationTests.TestProtectedControllerConfig.class})
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthSessionIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @TestConfiguration
    static class TestProtectedControllerConfig {

        @RestController
        static class TestProtectedController {

            @GetMapping("/api/v1/test-protected/me")
            Map<String, String> me(@CurrentUserId UUID userId) {
                return Map.of("userId", userId.toString());
            }
        }
    }

    @Test
    void loginIssuesJwtAndHashedRefreshTokenAndResolvesCurrentUserId() throws Exception {
        String email = "sofia.login@universidad.edu.pe";
        UUID userId = registerUser("Sofía Mendoza", email, "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> loginRes = postJson(client, "/api/v1/auth/login", """
                    {
                      "email": "SOFIA.LOGIN@universidad.edu.pe",
                      "password": "ClaveSegura123"
                    }
                    """);

            assertThat(loginRes.statusCode()).isEqualTo(200);
            JsonNode session = objectMapper.readTree(loginRes.body());
            String accessToken = session.get("accessToken").asString();
            String refreshToken = session.get("refreshToken").asString();
            assertThat(accessToken).isNotBlank();
            assertThat(refreshToken).isNotBlank();
            assertThat(session.get("tokenType").asString()).isEqualTo("Bearer");
            assertThat(session.get("expiresInSeconds").asLong()).isEqualTo(900L);
            assertThat(session.get("user").get("id").asString()).isEqualTo(userId.toString());

            String storedHash = jdbcTemplate.queryForObject(
                    "SELECT token_hash FROM refresh_tokens WHERE user_id = ? AND deleted_at IS NULL",
                    String.class,
                    userId
            );
            assertThat(storedHash).hasSize(64).isNotEqualTo(refreshToken);

            // Unauthenticated call returns 401 JSON ApiErrorResponse
            HttpResponse<String> unauthRes = client.send(
                    HttpRequest.newBuilder(URI.create(url("/api/v1/test-protected/me"))).GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(unauthRes.statusCode()).isEqualTo(401);
            assertThat(objectMapper.readTree(unauthRes.body()).get("error").asString()).isEqualTo("UNAUTHORIZED");

            // Tampered JWT returns 401 JSON ApiErrorResponse
            HttpResponse<String> tamperedRes = client.send(
                    HttpRequest.newBuilder(URI.create(url("/api/v1/test-protected/me")))
                            .header("Authorization", "Bearer " + accessToken + "tampered")
                            .GET()
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(tamperedRes.statusCode()).isEqualTo(401);

            // Valid JWT resolves exact @CurrentUserId
            HttpResponse<String> protectedRes = client.send(
                    HttpRequest.newBuilder(URI.create(url("/api/v1/test-protected/me")))
                            .header("Authorization", "Bearer " + accessToken)
                            .GET()
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(protectedRes.statusCode()).isEqualTo(200);
            assertThat(objectMapper.readTree(protectedRes.body()).get("userId").asString())
                    .isEqualTo(userId.toString());
        }
    }

    @Test
    void refreshRotatesTokensAndDetectsReuseAndLogoutRevokesSession() throws Exception {
        String email = "diego.refresh@universidad.edu.pe";
        registerUser("Diego Castro", email, "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> loginRes = postJson(client, "/api/v1/auth/login", """
                    {
                      "email": "%s",
                      "password": "ClaveSegura123"
                    }
                    """.formatted(email));
            assertThat(loginRes.statusCode()).isEqualTo(200);
            String refresh1 = objectMapper.readTree(loginRes.body()).get("refreshToken").asString();

            // Rotate refresh1 -> refresh2
            HttpResponse<String> refreshRes = postJson(client, "/api/v1/auth/refresh", """
                    { "refreshToken": "%s" }
                    """.formatted(refresh1));
            assertThat(refreshRes.statusCode()).isEqualTo(200);
            String refresh2 = objectMapper.readTree(refreshRes.body()).get("refreshToken").asString();
            assertThat(refresh2).isNotBlank().isNotEqualTo(refresh1);

            // Reusing refresh1 returns 401 and revokes active refresh2 too
            HttpResponse<String> reuseRes = postJson(client, "/api/v1/auth/refresh", """
                    { "refreshToken": "%s" }
                    """.formatted(refresh1));
            assertThat(reuseRes.statusCode()).isEqualTo(401);

            HttpResponse<String> revokedAfterReuse = postJson(client, "/api/v1/auth/refresh", """
                    { "refreshToken": "%s" }
                    """.formatted(refresh2));
            assertThat(revokedAfterReuse.statusCode()).isEqualTo(401);

            // Fresh login + logout invalidates refresh token
            HttpResponse<String> login2Res = postJson(client, "/api/v1/auth/login", """
                    {
                      "email": "%s",
                      "password": "ClaveSegura123"
                    }
                    """.formatted(email));
            String refresh3 = objectMapper.readTree(login2Res.body()).get("refreshToken").asString();

            HttpResponse<String> logoutRes = postJson(client, "/api/v1/auth/logout", """
                    { "refreshToken": "%s" }
                    """.formatted(refresh3));
            assertThat(logoutRes.statusCode()).isEqualTo(204);

            HttpResponse<String> afterLogout = postJson(client, "/api/v1/auth/refresh", """
                    { "refreshToken": "%s" }
                    """.formatted(refresh3));
            assertThat(afterLogout.statusCode()).isEqualTo(401);
        }
    }

    @Test
    void rateLimitsFailedLoginAttemptsWith429AndDocumentsEndpointsInOpenApi(CapturedOutput output) throws Exception {
        String email = "valeria.ratelimit@universidad.edu.pe";
        registerUser("Valeria Rojas", email, "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            for (int i = 0; i < 5; i++) {
                HttpResponse<String> failed = postJson(client, "/api/v1/auth/login", """
                        {
                          "email": "%s",
                          "password": "Incorrecta%d"
                        }
                        """.formatted(email, i));
                assertThat(failed.statusCode()).isEqualTo(401);
                if (i < 3) {
                    assertThat(failed.headers().firstValue("X-RateLimit-Remaining")).isEmpty();
                    assertThat(failed.headers().firstValue("Retry-After")).isEmpty();
                } else if (i == 3) {
                    assertThat(failed.headers().firstValue("X-RateLimit-Remaining")).contains("1");
                    assertThat(objectMapper.readTree(failed.body()).get("message").asString())
                            .contains("1 intento");
                } else {
                    assertThat(failed.headers().firstValue("X-RateLimit-Remaining")).contains("0");
                    assertThat(failed.headers().firstValue("Retry-After")).isPresent();
                }
            }

            HttpResponse<String> rateLimited = postJson(client, "/api/v1/auth/login", """
                    {
                      "email": "%s",
                      "password": "ClaveSegura123"
                    }
                    """.formatted(email));
            assertThat(rateLimited.statusCode()).isEqualTo(429);
            assertThat(rateLimited.headers().firstValue("Retry-After"))
                    .isPresent()
                    .hasValueSatisfying(val -> assertThat(Long.parseLong(val)).isPositive());
            assertThat(objectMapper.readTree(rateLimited.body()).get("error").asString())
                    .isEqualTo("TOO_MANY_REQUESTS");

            HttpResponse<String> spoofedAttempt = client.send(
                    HttpRequest.newBuilder(URI.create(url("/api/v1/auth/login")))
                            .header("Content-Type", "application/json")
                            .header("X-Forwarded-For", "198.51.100.77")
                            .header("True-Client-IP", "198.51.100.88")
                            .header("CF-Connecting-IP", "198.51.100.99")
                            .POST(HttpRequest.BodyPublishers.ofString("""
                                    {
                                      "email": "%s",
                                      "password": "ClaveSegura123"
                                    }
                                    """.formatted(email)))
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(spoofedAttempt.statusCode()).isEqualTo(429);
            assertThat(objectMapper.readTree(spoofedAttempt.body()).get("error").asString())
                    .isEqualTo("TOO_MANY_REQUESTS");

            assertThat(output.getOut())
                    .containsPattern("auth_login_failed reason=invalid_credentials clientHash=[0-9a-f]{12}")
                    .containsPattern("auth_login_rate_limited attempts=5 windowSeconds=900 clientHash=[0-9a-f]{12}")
                    .doesNotContain("valeria.ratelimit@universidad.edu.pe")
                    .doesNotContain("198.51.100");

            HttpResponse<String> openApi = client.send(
                    HttpRequest.newBuilder(URI.create(url("/v3/api-docs"))).GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(openApi.statusCode()).isEqualTo(200);
            assertThat(openApi.body())
                    .contains("/api/v1/auth/login")
                    .contains("/api/v1/auth/refresh")
                    .contains("/api/v1/auth/logout");
        }
    }

    private UUID registerUser(String name, String email, String password) throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = postJson(client, "/api/v1/auth/register", """
                    {
                      "name": "%s",
                      "email": "%s",
                      "password": "%s",
                      "termsAccepted": true,
                      "minimumAgeConfirmed": true
                    }
                    """.formatted(name, email, password));
            assertThat(response.statusCode()).isEqualTo(201);
            return UUID.fromString(objectMapper.readTree(response.body()).get("id").asString());
        }
    }

    private HttpResponse<String> postJson(HttpClient client, String path, String json) throws Exception {
        return client.send(
                HttpRequest.newBuilder(URI.create(url(path)))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json))
                        .build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }
}
