package com.semestr.backend.calendar;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.TestcontainersConfiguration;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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
class CalendarIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void fullIcsLifecycleIncludesAllPendingAndInvalidatesOnRegenerateAndRevoke_CA13_RN12_RNF21() throws Exception {
        AuthSession alice = registerAndLogin("Alice ICS", uniqueEmail("icsalice"), "ClaveSegura123");
        AuthSession bob = registerAndLogin("Bob ICS", uniqueEmail("icsbob"), "ClaveSegura123");
        Instant now = Instant.now().truncatedTo(ChronoUnit.SECONDS);

        try (var client = HttpClient.newHttpClient()) {
            // Initially no calendar token
            JsonNode initialProfile = objectMapper.readTree(get(client, "/api/v1/users/me", alice.accessToken()).body());
            assertThat(initialProfile.get("hasCalendarToken").asBoolean()).isFalse();

            // Create courses (one active, one archived) and activities covering all cases
            UUID activeCourse = createCourse(client, alice.accessToken(), "Cálculo IV");
            UUID archivedCourse = createCourse(client, alice.accessToken(), "Química Antigua");

            // Included: pending upcoming timed with endDate
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Examen futuro ICS",
                      "courseId": "%s",
                      "type": "EXAMEN",
                      "priority": "ALTA",
                      "dueDate": "%s",
                      "endDate": "%s"
                    }
                    """.formatted(activeCourse, now.plusSeconds(86400), now.plusSeconds(90000)));

            // Included: overdue pending
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Entrega atrasada ICS",
                      "dueDate": "%s"
                    }
                    """.formatted(now.minusSeconds(86400)));

            // Included: all_day pending
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Todo el día ICS",
                      "dueDate": "%s",
                      "allDay": true
                    }
                    """.formatted(now.plusSeconds(172800)));

            // Included: pending belonging to archived course (user product rule)
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Pendiente curso archivado ICS",
                      "courseId": "%s",
                      "dueDate": "%s"
                    }
                    """.formatted(archivedCourse, now.plusSeconds(259200)));
            assertThat(patchJson(client, "/api/v1/courses/" + archivedCourse, alice.accessToken(), """
                    { "archived": true }
                    """).statusCode()).isEqualTo(200);

            // Excluded: completed
            HttpResponse<String> completedCreate = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Completada oculta ICS",
                      "dueDate": "%s"
                    }
                    """.formatted(now.plusSeconds(3600)));
            String completedId = objectMapper.readTree(completedCreate.body()).get("id").asString();
            assertThat(postJson(client, "/api/v1/activities/" + completedId + "/complete", alice.accessToken(), "{}")
                    .statusCode()).isEqualTo(200);

            // Excluded: soft-deleted
            HttpResponse<String> deletedCreate = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Eliminada oculta ICS",
                      "dueDate": "%s"
                    }
                    """.formatted(now.plusSeconds(7200)));
            String deletedId = objectMapper.readTree(deletedCreate.body()).get("id").asString();
            assertThat(delete(client, "/api/v1/activities/" + deletedId, alice.accessToken()).statusCode())
                    .isEqualTo(204);

            // Excluded: Bob's activity (CA-04)
            postJson(client, "/api/v1/activities", bob.accessToken(), """
                    {
                      "title": "Actividad secreta de Bob",
                      "dueDate": "%s"
                    }
                    """.formatted(now.plusSeconds(3600)));

            // Generate first ICS token
            HttpResponse<String> tokenRes1 = postJson(client, "/api/v1/users/me/calendar-token", alice.accessToken(), "");
            assertThat(tokenRes1.statusCode()).isEqualTo(200);
            assertThat(tokenRes1.headers().firstValue("Cache-Control")).contains("no-store");
            JsonNode tokenJson1 = objectMapper.readTree(tokenRes1.body());
            String token1 = tokenJson1.get("token").asString();
            String feedPath1 = tokenJson1.get("feedPath").asString();
            assertThat(token1.length()).isGreaterThanOrEqualTo(43);
            assertThat(feedPath1).isEqualTo("/api/v1/calendar/" + token1 + ".ics");

            // DB stores only SHA-256 hex hash (64 chars), never raw token
            String storedHash = jdbcTemplate.queryForObject(
                    "SELECT calendar_token_hash FROM users WHERE id = ?",
                    String.class,
                    alice.userId()
            );
            assertThat(storedHash).hasSize(64).isNotEqualTo(token1);

            // PATCH /users/me must preserve calendar_token_hash and return hasCalendarToken=true
            HttpResponse<String> profilePatch = patchJson(client, "/api/v1/users/me", alice.accessToken(), """
                    { "name": "Alice ICS Actualizada" }
                    """);
            assertThat(profilePatch.statusCode()).isEqualTo(200);
            assertThat(objectMapper.readTree(profilePatch.body()).get("hasCalendarToken").asBoolean()).isTrue();
            String storedHashAfterPatch = jdbcTemplate.queryForObject(
                    "SELECT calendar_token_hash FROM users WHERE id = ?",
                    String.class,
                    alice.userId()
            );
            assertThat(storedHashAfterPatch).isEqualTo(storedHash);

            // Unauthenticated fetch with Accept: text/calendar returns 200 RFC 5545
            HttpResponse<String> feedRes1 = client.send(
                    HttpRequest.newBuilder(URI.create(url(feedPath1)))
                            .header("Accept", "text/calendar")
                            .GET()
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(feedRes1.statusCode()).isEqualTo(200);
            assertThat(feedRes1.headers().firstValue("Content-Type").orElse("")).startsWith("text/calendar");

            String unfolded = feedRes1.body().replace("\r\n ", "");
            assertThat(unfolded)
                    .contains("BEGIN:VCALENDAR\r\n")
                    .contains("[Cálculo IV] Examen futuro ICS")
                    .contains("Entrega atrasada ICS")
                    .contains("Estado: Atrasada")
                    .contains("Todo el día ICS")
                    .contains("DTSTART;VALUE=DATE:")
                    .contains("[Química Antigua] Pendiente curso archivado ICS")
                    .doesNotContain("Completada oculta ICS")
                    .doesNotContain("Eliminada oculta ICS")
                    .doesNotContain("Actividad secreta de Bob");

            // Regenerate -> old token immediately returns 404 JSON with redacted path even with Accept: text/calendar
            HttpResponse<String> tokenRes2 = postJson(client, "/api/v1/users/me/calendar-token", alice.accessToken(), "");
            assertThat(tokenRes2.statusCode()).isEqualTo(200);
            String token2 = objectMapper.readTree(tokenRes2.body()).get("token").asString();
            assertThat(token2).isNotEqualTo(token1);

            HttpResponse<String> oldFeedRes = client.send(
                    HttpRequest.newBuilder(URI.create(url(feedPath1)))
                            .header("Accept", "text/calendar")
                            .GET()
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(oldFeedRes.statusCode()).isEqualTo(404);
            assertThat(oldFeedRes.headers().firstValue("Content-Type").orElse("")).contains("application/json");
            JsonNode oldErr = objectMapper.readTree(oldFeedRes.body());
            assertThat(oldErr.get("path").asString()).isEqualTo("/api/v1/calendar/[REDACTED].ics");
            assertThat(oldFeedRes.body()).doesNotContain(token1);

            // New token works
            String feedPath2 = "/api/v1/calendar/" + token2 + ".ics";
            assertThat(client.send(
                    HttpRequest.newBuilder(URI.create(url(feedPath2))).GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            ).statusCode()).isEqualTo(200);

            // Revoke -> 204, hasCalendarToken=false, feed immediately returns 404
            assertThat(delete(client, "/api/v1/users/me/calendar-token", alice.accessToken()).statusCode())
                    .isEqualTo(204);
            assertThat(objectMapper.readTree(get(client, "/api/v1/users/me", alice.accessToken()).body())
                    .get("hasCalendarToken").asBoolean()).isFalse();
            assertThat(client.send(
                    HttpRequest.newBuilder(URI.create(url(feedPath2))).GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            ).statusCode()).isEqualTo(404);
        }
    }

    private UUID createCourse(HttpClient client, String token, String name) throws Exception {
        HttpResponse<String> res = postJson(client, "/api/v1/courses", token, """
                { "name": "%s" }
                """.formatted(name));
        assertThat(res.statusCode()).isEqualTo(201);
        return UUID.fromString(objectMapper.readTree(res.body()).get("id").asString());
    }

    private AuthSession registerAndLogin(String name, String email, String password) throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> registerRes = postJson(client, "/api/v1/auth/register", null, """
                    {
                      "name": "%s",
                      "email": "%s",
                      "password": "%s",
                      "termsAccepted": true,
                      "minimumAgeConfirmed": true
                    }
                    """.formatted(name, email, password));
            assertThat(registerRes.statusCode()).isEqualTo(201);

            HttpResponse<String> loginRes = postJson(client, "/api/v1/auth/login", null, """
                    { "email": "%s", "password": "%s" }
                    """.formatted(email, password));
            assertThat(loginRes.statusCode()).isEqualTo(200);
            JsonNode loginJson = objectMapper.readTree(loginRes.body());
            return new AuthSession(
                    UUID.fromString(loginJson.get("user").get("id").asString()),
                    loginJson.get("accessToken").asString()
            );
        }
    }

    private static String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@universidad.edu.pe";
    }

    private HttpResponse<String> get(HttpClient client, String path, String bearerToken) throws Exception {
        return client.send(
                HttpRequest.newBuilder(URI.create(url(path)))
                        .header("Authorization", "Bearer " + bearerToken)
                        .GET()
                        .build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private HttpResponse<String> postJson(HttpClient client, String path, String bearerToken, String json) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url(path)))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
        if (bearerToken != null) {
            builder.header("Authorization", "Bearer " + bearerToken);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> patchJson(HttpClient client, String path, String bearerToken, String json) throws Exception {
        return client.send(
                HttpRequest.newBuilder(URI.create(url(path)))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + bearerToken)
                        .method("PATCH", HttpRequest.BodyPublishers.ofString(json))
                        .build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private HttpResponse<String> delete(HttpClient client, String path, String bearerToken) throws Exception {
        return client.send(
                HttpRequest.newBuilder(URI.create(url(path)))
                        .header("Authorization", "Bearer " + bearerToken)
                        .DELETE()
                        .build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }

    private record AuthSession(UUID userId, String accessToken) {
    }
}
