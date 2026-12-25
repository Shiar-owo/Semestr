package com.semestr.backend.user;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.TestcontainersConfiguration;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class UserProfileIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void getProfileReturnsAuthenticatedUserDetails() throws Exception {
        AuthSession session = registerAndLogin("Lucía Perfil", uniqueEmail("get"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = get(client, "/api/v1/users/me", session.accessToken());

            assertThat(response.statusCode()).isEqualTo(200);
            JsonNode body = objectMapper.readTree(response.body());
            assertThat(body.get("id").asString()).isEqualTo(session.userId().toString());
            assertThat(body.get("name").asString()).isEqualTo("Lucía Perfil");
            assertThat(body.get("email").asString()).isEqualTo(session.email());
            assertThat(body.get("timezone").asString()).isEqualTo("America/Lima");
            assertThat(body.get("dateFormat").asString()).isEqualTo("WEEKDAY_LONG");
            assertThat(body.get("educationLevel").isNull()).isTrue();
            assertThat(body.get("defaultReminderMinutes").isNull()).isTrue();
        }
    }

    @Test
    void getProfileWithoutTokenReturns401() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = get(client, "/api/v1/users/me", null);
            assertThat(response.statusCode()).isEqualTo(401);
        }
    }

    @Test
    void patchUpdatesAllFieldsThenPartialPatchAndExplicitNullClear() throws Exception {
        AuthSession session = registerAndLogin("Mateo Rojas", uniqueEmail("patch"), "ClaveSegura123");
        Instant initialUpdatedAt = jdbcTemplate.queryForObject(
                "SELECT updated_at FROM users WHERE id = ?",
                Instant.class,
                session.userId()
        );

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> updateAll = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    {
                      "name": "  Mateo R. Rojas  ",
                      "timezone": "America/Bogota",
                      "dateFormat": "WEEKDAY_SHORT",
                      "educationLevel": "MAESTRIA",
                      "defaultReminderMinutes": 1440
                    }
                    """);

            assertThat(updateAll.statusCode()).isEqualTo(200);
            JsonNode updatedBody = objectMapper.readTree(updateAll.body());
            assertThat(updatedBody.get("name").asString()).isEqualTo("Mateo R. Rojas");
            assertThat(updatedBody.get("timezone").asString()).isEqualTo("America/Bogota");
            assertThat(updatedBody.get("dateFormat").asString()).isEqualTo("WEEKDAY_SHORT");
            assertThat(updatedBody.get("educationLevel").asString()).isEqualTo("MAESTRIA");
            assertThat(updatedBody.get("defaultReminderMinutes").asInt()).isEqualTo(1440);

            Instant nextUpdatedAt = jdbcTemplate.queryForObject(
                    "SELECT updated_at FROM users WHERE id = ?",
                    Instant.class,
                    session.userId()
            );
            assertThat(nextUpdatedAt).isAfterOrEqualTo(initialUpdatedAt);

            // Partial patch preserves untouched fields
            HttpResponse<String> partial = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    {
                      "timezone": "Europe/Madrid"
                    }
                    """);
            assertThat(partial.statusCode()).isEqualTo(200);
            JsonNode partialBody = objectMapper.readTree(partial.body());
            assertThat(partialBody.get("name").asString()).isEqualTo("Mateo R. Rojas");
            assertThat(partialBody.get("timezone").asString()).isEqualTo("Europe/Madrid");
            assertThat(partialBody.get("dateFormat").asString()).isEqualTo("WEEKDAY_SHORT");
            assertThat(partialBody.get("educationLevel").asString()).isEqualTo("MAESTRIA");
            assertThat(partialBody.get("defaultReminderMinutes").asInt()).isEqualTo(1440);

            // Explicit nulls clear nullable fields
            HttpResponse<String> cleared = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    {
                      "educationLevel": null,
                      "defaultReminderMinutes": null
                    }
                    """);
            assertThat(cleared.statusCode()).isEqualTo(200);
            JsonNode clearedBody = objectMapper.readTree(cleared.body());
            assertThat(clearedBody.get("educationLevel").isNull()).isTrue();
            assertThat(clearedBody.get("defaultReminderMinutes").isNull()).isTrue();
            assertThat(clearedBody.get("timezone").asString()).isEqualTo("Europe/Madrid");

            HttpResponse<String> reloaded = get(client, "/api/v1/users/me", session.accessToken());
            assertThat(reloaded.statusCode()).isEqualTo(200);
            JsonNode reloadedBody = objectMapper.readTree(reloaded.body());
            assertThat(reloadedBody.get("educationLevel").isNull()).isTrue();
            assertThat(reloadedBody.get("defaultReminderMinutes").isNull()).isTrue();
        }
    }

    @Test
    void patchRejectsInvalidPayloadsAndLeavesDatabaseUnchanged() throws Exception {
        AuthSession session = registerAndLogin("Camila Paz", uniqueEmail("invalid"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> badTz = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "timezone": "Mars/Olympus" }
                    """);
            assertThat(badTz.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(badTz.body()).get("message").asString())
                    .contains("zona horaria");

            HttpResponse<String> badLevel = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "educationLevel": "PRIMARIA" }
                    """);
            assertThat(badLevel.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(badLevel.body()).get("error").asString())
                    .isEqualTo("VALIDATION_ERROR");

            HttpResponse<String> badDateFormat = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "dateFormat": "CUSTOM_FORMAT" }
                    """);
            assertThat(badDateFormat.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(badDateFormat.body()).get("error").asString())
                    .isEqualTo("VALIDATION_ERROR");

            HttpResponse<String> nullDateFormat = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "dateFormat": null }
                    """);
            assertThat(nullDateFormat.statusCode()).isEqualTo(400);

            HttpResponse<String> badReminder = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "defaultReminderMinutes": -5 }
                    """);
            assertThat(badReminder.statusCode()).isEqualTo(400);

            HttpResponse<String> blankName = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "name": "   " }
                    """);
            assertThat(blankName.statusCode()).isEqualTo(400);

            HttpResponse<String> nullName = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "name": null }
                    """);
            assertThat(nullName.statusCode()).isEqualTo(400);

            HttpResponse<String> malformedType = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "defaultReminderMinutes": "abc" }
                    """);
            assertThat(malformedType.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(malformedType.body()).get("error").asString())
                    .isEqualTo("VALIDATION_ERROR");

            String persistedName = jdbcTemplate.queryForObject(
                    "SELECT name FROM users WHERE id = ?",
                    String.class,
                    session.userId()
            );
            String persistedTimezone = jdbcTemplate.queryForObject(
                    "SELECT timezone FROM users WHERE id = ?",
                    String.class,
                    session.userId()
            );
            assertThat(persistedName).isEqualTo("Camila Paz");
            assertThat(persistedTimezone).isEqualTo("America/Lima");
        }
    }

    @Test
    void patchPreservesNonDomainColumnsLikeCalendarTokenHash() throws Exception {
        AuthSession session = registerAndLogin("Diego Token", uniqueEmail("preserve"), "ClaveSegura123");
        String fakeHash = "a".repeat(64);
        jdbcTemplate.update(
                "UPDATE users SET calendar_token_hash = ? WHERE id = ?",
                fakeHash,
                session.userId()
        );

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "timezone": "America/Santiago" }
                    """);
            assertThat(response.statusCode()).isEqualTo(200);

            String storedHash = jdbcTemplate.queryForObject(
                    "SELECT calendar_token_hash FROM users WHERE id = ?",
                    String.class,
                    session.userId()
            );
            assertThat(storedHash).isEqualTo(fakeHash);
        }
    }

    @Test
    void profileUpdatesAreStrictlyIsolatedPerUser_CA04() throws Exception {
        AuthSession userA = registerAndLogin("Usuario A", uniqueEmail("usera"), "ClaveSegura123");
        AuthSession userB = registerAndLogin("Usuario B", uniqueEmail("userb"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> patchB = patchJson(client, "/api/v1/users/me", userB.accessToken(), """
                    {
                      "name": "Usuario B Modificado",
                      "timezone": "America/Mexico_City",
                      "educationLevel": "DOCTORADO"
                    }
                    """);
            assertThat(patchB.statusCode()).isEqualTo(200);

            HttpResponse<String> getA = get(client, "/api/v1/users/me", userA.accessToken());
            assertThat(getA.statusCode()).isEqualTo(200);
            JsonNode bodyA = objectMapper.readTree(getA.body());
            assertThat(bodyA.get("name").asString()).isEqualTo("Usuario A");
            assertThat(bodyA.get("timezone").asString()).isEqualTo("America/Lima");
            assertThat(bodyA.get("educationLevel").isNull()).isTrue();
        }
    }

    @Test
    void softDeletedUserReceives404OnGetAndPatch() throws Exception {
        AuthSession session = registerAndLogin("Elena Borrada", uniqueEmail("deleted"), "ClaveSegura123");
        jdbcTemplate.update("UPDATE users SET deleted_at = NOW() WHERE id = ?", session.userId());

        try (var client = HttpClient.newHttpClient()) {
            assertThat(get(client, "/api/v1/users/me", session.accessToken()).statusCode()).isEqualTo(404);
            assertThat(patchJson(client, "/api/v1/users/me", session.accessToken(), """
                    { "timezone": "Europe/Madrid" }
                    """).statusCode()).isEqualTo(404);
        }
    }

    @Test
    void openApiDocumentsGetAndPatchUsersMe() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = get(client, "/v3/api-docs", null);
            assertThat(response.statusCode()).isEqualTo(200);
            JsonNode root = objectMapper.readTree(response.body());
            JsonNode usersMe = root.get("paths").get("/api/v1/users/me");
            assertThat(usersMe).isNotNull();
            assertThat(usersMe.has("get")).isTrue();
            assertThat(usersMe.has("patch")).isTrue();
        }
    }

    private AuthSession registerAndLogin(String name, String email, String password) throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> registerRes = postJson(client, "/api/v1/auth/register", """
                    {
                      "name": "%s",
                      "email": "%s",
                      "password": "%s",
                      "termsAccepted": true,
                      "minimumAgeConfirmed": true
                    }
                    """.formatted(name, email, password));
            assertThat(registerRes.statusCode()).isEqualTo(201);
            UUID userId = UUID.fromString(objectMapper.readTree(registerRes.body()).get("id").asString());

            HttpResponse<String> loginRes = postJson(client, "/api/v1/auth/login", """
                    {
                      "email": "%s",
                      "password": "%s"
                    }
                    """.formatted(email, password));
            assertThat(loginRes.statusCode()).isEqualTo(200);
            String accessToken = objectMapper.readTree(loginRes.body()).get("accessToken").asString();
            return new AuthSession(userId, email, accessToken);
        }
    }

    private static String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@universidad.edu.pe";
    }

    private HttpResponse<String> get(HttpClient client, String path, String bearerToken) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url(path))).GET();
        if (bearerToken != null) {
            builder.header("Authorization", "Bearer " + bearerToken);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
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

    private HttpResponse<String> patchJson(
            HttpClient client,
            String path,
            String bearerToken,
            String json
    ) throws Exception {
        return client.send(
                HttpRequest.newBuilder(URI.create(url(path)))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + bearerToken)
                        .method("PATCH", HttpRequest.BodyPublishers.ofString(json))
                        .build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }

    private record AuthSession(UUID userId, String email, String accessToken) {
    }
}
