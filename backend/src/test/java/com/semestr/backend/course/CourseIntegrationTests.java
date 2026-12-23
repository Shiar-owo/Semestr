package com.semestr.backend.course;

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
class CourseIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            assertThat(get(client, "/api/v1/courses", null).statusCode()).isEqualTo(401);
            assertThat(postJson(client, "/api/v1/courses", null, """
                    { "name": "Cálculo I" }
                    """).statusCode()).isEqualTo(401);
        }
    }

    @Test
    void fullCrudLifecycleWithSoftDelete() throws Exception {
        AuthSession session = registerAndLogin("Lucía Cursos", uniqueEmail("crud"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> createFull = postJson(client, "/api/v1/courses", session.accessToken(), """
                    {
                      "name": "  Cálculo II  ",
                      "code": "MAT-201",
                      "professor": "Dr. Juan Pérez",
                      "period": "2026-II",
                      "description": "Cálculo multivariable e integrales múltiples",
                      "color": "#059669"
                    }
                    """);
            assertThat(createFull.statusCode()).isEqualTo(201);
            JsonNode calc = objectMapper.readTree(createFull.body());
            UUID calcId = UUID.fromString(calc.get("id").asString());
            assertThat(createFull.headers().firstValue("Location"))
                    .contains("/api/v1/courses/" + calcId);
            assertThat(calc.get("name").asString()).isEqualTo("Cálculo II");
            assertThat(calc.get("code").asString()).isEqualTo("MAT-201");
            assertThat(calc.get("professor").asString()).isEqualTo("Dr. Juan Pérez");
            assertThat(calc.get("period").asString()).isEqualTo("2026-II");
            assertThat(calc.get("description").asString()).isEqualTo("Cálculo multivariable e integrales múltiples");
            assertThat(calc.get("color").asString()).isEqualTo("#059669");
            assertThat(calc.get("archived").asBoolean()).isFalse();

            HttpResponse<String> createMinimal = postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "Álgebra Lineal" }
                    """);
            assertThat(createMinimal.statusCode()).isEqualTo(201);
            JsonNode algebra = objectMapper.readTree(createMinimal.body());
            assertThat(algebra.get("color").asString()).isEqualTo("#2563EB");

            HttpResponse<String> listRes = get(client, "/api/v1/courses", session.accessToken());
            assertThat(listRes.statusCode()).isEqualTo(200);
            JsonNode list = objectMapper.readTree(listRes.body());
            assertThat(list.size()).isEqualTo(2);
            assertThat(java.util.List.of(
                    list.get(0).get("name").asString(),
                    list.get(1).get("name").asString()
            )).containsExactlyInAnyOrder("Cálculo II", "Álgebra Lineal");

            HttpResponse<String> detailRes = get(client, "/api/v1/courses/" + calcId, session.accessToken());
            assertThat(detailRes.statusCode()).isEqualTo(200);
            assertThat(objectMapper.readTree(detailRes.body()).get("id").asString()).isEqualTo(calcId.toString());

            // Partial patch preserves untouched fields
            HttpResponse<String> patchPartial = patchJson(client, "/api/v1/courses/" + calcId, session.accessToken(), """
                    {
                      "name": "Cálculo Vectorial",
                      "color": "#7c3aed"
                    }
                    """);
            assertThat(patchPartial.statusCode()).isEqualTo(200);
            JsonNode patched = objectMapper.readTree(patchPartial.body());
            assertThat(patched.get("name").asString()).isEqualTo("Cálculo Vectorial");
            assertThat(patched.get("color").asString()).isEqualTo("#7C3AED");
            assertThat(patched.get("code").asString()).isEqualTo("MAT-201");
            assertThat(patched.get("professor").asString()).isEqualTo("Dr. Juan Pérez");
            assertThat(patched.get("period").asString()).isEqualTo("2026-II");
            assertThat(patched.get("description").asString()).isEqualTo("Cálculo multivariable e integrales múltiples");

            // Explicit nulls clear optional fields
            HttpResponse<String> patchClear = patchJson(client, "/api/v1/courses/" + calcId, session.accessToken(), """
                    {
                      "code": null,
                      "professor": null,
                      "period": null,
                      "description": null
                    }
                    """);
            assertThat(patchClear.statusCode()).isEqualTo(200);
            JsonNode cleared = objectMapper.readTree(patchClear.body());
            assertThat(cleared.get("code").isNull()).isTrue();
            assertThat(cleared.get("professor").isNull()).isTrue();
            assertThat(cleared.get("period").isNull()).isTrue();
            assertThat(cleared.get("description").isNull()).isTrue();
            String persistedDescription = jdbcTemplate.queryForObject(
                    "SELECT description FROM courses WHERE id = ?",
                    String.class,
                    calcId
            );
            assertThat(persistedDescription).isNull();

            // Soft delete
            HttpResponse<String> deleteRes = delete(client, "/api/v1/courses/" + calcId, session.accessToken());
            assertThat(deleteRes.statusCode()).isEqualTo(204);

            Instant deletedAt = jdbcTemplate.queryForObject(
                    "SELECT deleted_at FROM courses WHERE id = ?",
                    Instant.class,
                    calcId
            );
            assertThat(deletedAt).isNotNull();

            JsonNode listAfterDelete = objectMapper.readTree(
                    get(client, "/api/v1/courses", session.accessToken()).body()
            );
            assertThat(listAfterDelete.size()).isEqualTo(1);
            assertThat(get(client, "/api/v1/courses/" + calcId, session.accessToken()).statusCode()).isEqualTo(404);
            assertThat(patchJson(client, "/api/v1/courses/" + calcId, session.accessToken(), """
                    { "name": "Revivir" }
                    """).statusCode()).isEqualTo(404);
            assertThat(delete(client, "/api/v1/courses/" + calcId, session.accessToken()).statusCode()).isEqualTo(404);
        }
    }

    @Test
    void supportsClientGeneratedUuidAndRejectsDuplicateId() throws Exception {
        AuthSession session = registerAndLogin("Mateo UUID", uniqueEmail("uuid"), "ClaveSegura123");
        UUID clientId = UUID.randomUUID();

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> first = postJson(client, "/api/v1/courses", session.accessToken(), """
                    {
                      "id": "%s",
                      "name": "Estructuras de Datos"
                    }
                    """.formatted(clientId));
            assertThat(first.statusCode()).isEqualTo(201);
            assertThat(objectMapper.readTree(first.body()).get("id").asString()).isEqualTo(clientId.toString());

            HttpResponse<String> duplicate = postJson(client, "/api/v1/courses", session.accessToken(), """
                    {
                      "id": "%s",
                      "name": "Otro curso"
                    }
                    """.formatted(clientId));
            assertThat(duplicate.statusCode()).isEqualTo(409);
            assertThat(objectMapper.readTree(duplicate.body()).get("error").asString()).isEqualTo("CONFLICT");
        }
    }

    @Test
    void rejectsInvalidPayloadsAndMalformedPathUuid() throws Exception {
        AuthSession session = registerAndLogin("Camila Valida", uniqueEmail("invalid"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            assertThat(postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "   " }
                    """).statusCode()).isEqualTo(400);

            assertThat(postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "Física", "color": "rojo" }
                    """).statusCode()).isEqualTo(400);

            assertThat(postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "Física", "color": "#FFF" }
                    """).statusCode()).isEqualTo(400);

            assertThat(postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "Física", "code": "%s" }
                    """.formatted("X".repeat(31))).statusCode()).isEqualTo(400);

            assertThat(postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "Física", "description": "%s" }
                    """.formatted("D".repeat(1001))).statusCode()).isEqualTo(400);

            HttpResponse<String> badPathId = get(client, "/api/v1/courses/not-a-uuid", session.accessToken());
            assertThat(badPathId.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(badPathId.body()).get("error").asString()).isEqualTo("VALIDATION_ERROR");

            HttpResponse<String> created = postJson(client, "/api/v1/courses", session.accessToken(), """
                    { "name": "Química General" }
                    """);
            String courseId = objectMapper.readTree(created.body()).get("id").asString();
            assertThat(patchJson(client, "/api/v1/courses/" + courseId, session.accessToken(), """
                    { "name": null }
                    """).statusCode()).isEqualTo(400);

            assertThat(patchJson(client, "/api/v1/courses/" + courseId, session.accessToken(), """
                    { "archived": null }
                    """).statusCode()).isEqualTo(400);

            assertThat(delete(client, "/api/v1/courses/" + courseId + "?activityAction=INVALID", session.accessToken()).statusCode())
                    .isEqualTo(400);
        }
    }

    @Test
    void enforcesStrictCrossUserIsolation_CA04() throws Exception {
        AuthSession userA = registerAndLogin("Usuario A", uniqueEmail("usera"), "ClaveSegura123");
        AuthSession userB = registerAndLogin("Usuario B", uniqueEmail("userb"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> createA = postJson(client, "/api/v1/courses", userA.accessToken(), """
                    { "name": "Curso Privado A", "code": "PRI-01" }
                    """);
            assertThat(createA.statusCode()).isEqualTo(201);
            UUID courseAId = UUID.fromString(objectMapper.readTree(createA.body()).get("id").asString());

            JsonNode listB = objectMapper.readTree(get(client, "/api/v1/courses", userB.accessToken()).body());
            assertThat(listB.size()).isEqualTo(0);

            assertThat(get(client, "/api/v1/courses/" + courseAId, userB.accessToken()).statusCode()).isEqualTo(404);
            assertThat(patchJson(client, "/api/v1/courses/" + courseAId, userB.accessToken(), """
                    { "name": "Intruso" }
                    """).statusCode()).isEqualTo(404);
            assertThat(delete(client, "/api/v1/courses/" + courseAId, userB.accessToken()).statusCode()).isEqualTo(404);

            String persistedName = jdbcTemplate.queryForObject(
                    "SELECT name FROM courses WHERE id = ?",
                    String.class,
                    courseAId
            );
            Instant deletedAt = jdbcTemplate.queryForObject(
                    "SELECT deleted_at FROM courses WHERE id = ?",
                    Instant.class,
                    courseAId
            );
            assertThat(persistedName).isEqualTo("Curso Privado A");
            assertThat(deletedAt).isNull();
        }
    }

    @Test
    void openApiDocumentsCoursesEndpoints() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = get(client, "/v3/api-docs", null);
            assertThat(response.statusCode()).isEqualTo(200);
            JsonNode paths = objectMapper.readTree(response.body()).get("paths");

            JsonNode collection = paths.get("/api/v1/courses");
            assertThat(collection).isNotNull();
            assertThat(collection.has("get")).isTrue();
            assertThat(collection.has("post")).isTrue();

            JsonNode item = paths.get("/api/v1/courses/{id}");
            assertThat(item).isNotNull();
            assertThat(item.has("get")).isTrue();
            assertThat(item.has("patch")).isTrue();
            assertThat(item.has("delete")).isTrue();
        }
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
                    {
                      "email": "%s",
                      "password": "%s"
                    }
                    """.formatted(email, password));
            assertThat(loginRes.statusCode()).isEqualTo(200);
            String accessToken = objectMapper.readTree(loginRes.body()).get("accessToken").asString();
            return new AuthSession(accessToken);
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

    private HttpResponse<String> postJson(
            HttpClient client,
            String path,
            String bearerToken,
            String json
    ) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url(path)))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
        if (bearerToken != null) {
            builder.header("Authorization", "Bearer " + bearerToken);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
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

    private record AuthSession(String accessToken) {
    }
}
