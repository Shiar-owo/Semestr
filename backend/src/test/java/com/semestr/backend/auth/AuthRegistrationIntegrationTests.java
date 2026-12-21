package com.semestr.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.TestcontainersConfiguration;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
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
class AuthRegistrationIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void registersNewUserWithHashedPasswordAndDefaultTimezone() throws Exception {
        String payload = """
                {
                  "name": "Lucía Paredes",
                  "email": "Lucia.Paredes@Universidad.edu.pe",
                  "password": "MiPasswordSegura123",
                  "termsAccepted": true,
                  "minimumAgeConfirmed": true
                }
                """;

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = postJson(client, "/api/v1/auth/register", payload);

            assertThat(response.statusCode()).isEqualTo(201);
            JsonNode body = objectMapper.readTree(response.body());
            assertThat(body.get("id").asString()).isNotBlank();
            assertThat(body.get("name").asString()).isEqualTo("Lucía Paredes");
            assertThat(body.get("email").asString()).isEqualTo("lucia.paredes@universidad.edu.pe");
            assertThat(body.get("timezone").asString()).isEqualTo("America/Lima");
            assertThat(body.get("createdAt").asString()).isNotBlank();
            assertThat(body.has("password")).isFalse();
            assertThat(body.has("passwordHash")).isFalse();

            String storedHash = jdbcTemplate.queryForObject(
                    "SELECT password_hash FROM users WHERE LOWER(email) = 'lucia.paredes@universidad.edu.pe' AND deleted_at IS NULL",
                    String.class
            );
            assertThat(storedHash)
                    .isNotBlank()
                    .startsWith("$2")
                    .isNotEqualTo("MiPasswordSegura123");
        }
    }

    @Test
    void returns409ConflictWhenRegisteringDuplicateEmail_RN06() throws Exception {
        String firstPayload = """
                {
                  "name": "Carlos Ruiz",
                  "email": "carlos.duplicado@universidad.edu.pe",
                  "password": "Password1234",
                  "termsAccepted": true,
                  "minimumAgeConfirmed": true
                }
                """;
        String duplicatePayload = """
                {
                  "name": "Carlos Otro",
                  "email": "CARLOS.DUPLICADO@universidad.edu.pe",
                  "password": "Password1234",
                  "termsAccepted": true,
                  "minimumAgeConfirmed": true
                }
                """;

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> first = postJson(client, "/api/v1/auth/register", firstPayload);
            assertThat(first.statusCode()).isEqualTo(201);

            HttpResponse<String> second = postJson(client, "/api/v1/auth/register", duplicatePayload);
            assertThat(second.statusCode()).isEqualTo(409);

            JsonNode error = objectMapper.readTree(second.body());
            assertThat(error.get("status").asInt()).isEqualTo(409);
            assertThat(error.get("error").asString()).isEqualTo("CONFLICT");
            assertThat(error.get("message").asString()).contains("correo");
        }
    }

    @Test
    void rejectsRegistrationWhenTermsOrMinimumAgeAreNotConfirmed_CA12() throws Exception {
        String withoutTerms = """
                {
                  "name": "Mateo Vega",
                  "email": "mateo.sinterminos@universidad.edu.pe",
                  "password": "Password1234",
                  "termsAccepted": false,
                  "minimumAgeConfirmed": true
                }
                """;
        String withoutAge = """
                {
                  "name": "Mateo Vega",
                  "email": "mateo.menoredad@universidad.edu.pe",
                  "password": "Password1234",
                  "termsAccepted": true,
                  "minimumAgeConfirmed": false
                }
                """;

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> res1 = postJson(client, "/api/v1/auth/register", withoutTerms);
            assertThat(res1.statusCode()).isEqualTo(400);
            JsonNode err1 = objectMapper.readTree(res1.body());
            assertThat(err1.get("error").asString()).isEqualTo("VALIDATION_ERROR");
            assertThat(err1.get("message").asString()).contains("términos");

            HttpResponse<String> res2 = postJson(client, "/api/v1/auth/register", withoutAge);
            assertThat(res2.statusCode()).isEqualTo(400);
            JsonNode err2 = objectMapper.readTree(res2.body());
            assertThat(err2.get("error").asString()).isEqualTo("VALIDATION_ERROR");
            assertThat(err2.get("message").asString()).contains("18 años");
        }

        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE email IN ('mateo.sinterminos@universidad.edu.pe', 'mateo.menoredad@universidad.edu.pe')",
                Integer.class
        );
        assertThat(count).isZero();
    }

    @Test
    void openApiDocumentsRegisterEndpoint() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> response = client.send(
                    HttpRequest.newBuilder(URI.create(url("/v3/api-docs"))).GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(response.body()).contains("/api/v1/auth/register");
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
