package com.semestr.backend.course;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.TestcontainersConfiguration;
import com.semestr.backend.activity.domain.port.out.CourseActivityCascadePort;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.BooleanSupplier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Import({
        TestcontainersConfiguration.class,
        CourseActivityModulithIntegrationTests.InMemoryActivityCascadeConfig.class
})
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CourseActivityModulithIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private InMemoryCourseActivityCascadeAdapter fakeActivities;

    @BeforeEach
    void clearFakeActivities() {
        fakeActivities.clear();
    }

    @TestConfiguration
    static class InMemoryActivityCascadeConfig {

        @Bean
        @Primary
        InMemoryCourseActivityCascadeAdapter inMemoryCourseActivityCascadeAdapter() {
            return new InMemoryCourseActivityCascadeAdapter();
        }
    }

    record FakeActivity(UUID id, UUID userId, UUID courseId, Instant deletedAt) {
    }

    static class InMemoryCourseActivityCascadeAdapter implements CourseActivityCascadePort {

        private final Map<UUID, FakeActivity> store = new ConcurrentHashMap<>();

        void clear() {
            store.clear();
        }

        UUID addActivity(UUID userId, UUID courseId) {
            UUID id = UUID.randomUUID();
            store.put(id, new FakeActivity(id, userId, courseId, null));
            return id;
        }

        FakeActivity get(UUID id) {
            return store.get(id);
        }

        @Override
        public long countActiveByCourseId(UUID userId, UUID courseId) {
            return store.values().stream()
                    .filter(a -> a.userId().equals(userId)
                            && courseId.equals(a.courseId())
                            && a.deletedAt() == null)
                    .count();
        }

        @Override
        public void unlinkFromCourse(UUID userId, UUID courseId, Instant updatedAt) {
            store.replaceAll((id, a) -> a.userId().equals(userId) && courseId.equals(a.courseId()) && a.deletedAt() == null
                    ? new FakeActivity(a.id(), a.userId(), null, null)
                    : a);
        }

        @Override
        public void softDeleteByCourseId(UUID userId, UUID courseId, Instant deletedAt) {
            store.replaceAll((id, a) -> a.userId().equals(userId) && courseId.equals(a.courseId()) && a.deletedAt() == null
                    ? new FakeActivity(a.id(), a.userId(), a.courseId(), deletedAt)
                    : a);
        }
    }

    @Test
    void archivingAndRestoringCourseFiltersListsAndPreservesActivities_CA06_RN10() throws Exception {
        AuthSession session = registerAndLogin("Sofía Archivo", uniqueEmail("archive"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            UUID courseId = createCourse(client, session.accessToken(), "Cálculo I");
            UUID activityId = fakeActivities.addActivity(session.userId(), courseId);

            HttpResponse<String> archiveRes = patchJson(client, "/api/v1/courses/" + courseId, session.accessToken(), """
                    { "archived": true }
                    """);
            assertThat(archiveRes.statusCode()).isEqualTo(200);
            assertThat(objectMapper.readTree(archiveRes.body()).get("archived").asBoolean()).isTrue();

            assertThat(objectMapper.readTree(get(client, "/api/v1/courses?archived=false", session.accessToken()).body()).size())
                    .isEqualTo(0);
            JsonNode archivedList = objectMapper.readTree(get(client, "/api/v1/courses?archived=true", session.accessToken()).body());
            assertThat(archivedList.size()).isEqualTo(1);
            assertThat(archivedList.get(0).get("id").asString()).isEqualTo(courseId.toString());
            assertThat(objectMapper.readTree(get(client, "/api/v1/courses", session.accessToken()).body()).size())
                    .isEqualTo(1);

            // RN-10: Activity stays untouched
            FakeActivity afterArchive = fakeActivities.get(activityId);
            assertThat(afterArchive.courseId()).isEqualTo(courseId);
            assertThat(afterArchive.deletedAt()).isNull();

            // Restore course
            HttpResponse<String> restoreRes = patchJson(client, "/api/v1/courses/" + courseId, session.accessToken(), """
                    { "archived": false }
                    """);
            assertThat(restoreRes.statusCode()).isEqualTo(200);
            assertThat(objectMapper.readTree(restoreRes.body()).get("archived").asBoolean()).isFalse();
            assertThat(objectMapper.readTree(get(client, "/api/v1/courses?archived=false", session.accessToken()).body()).size())
                    .isEqualTo(1);
            assertThat(objectMapper.readTree(get(client, "/api/v1/courses?archived=true", session.accessToken()).body()).size())
                    .isEqualTo(0);
        }
    }

    @Test
    void deletingCourseWithActivitiesRequiresExplicitStrategy_CUR04() throws Exception {
        AuthSession session = registerAndLogin("Ana Estrategia", uniqueEmail("guard"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            UUID courseId = createCourse(client, session.accessToken(), "Física II");
            UUID activityId = fakeActivities.addActivity(session.userId(), courseId);

            HttpResponse<String> deleteWithoutAction = delete(client, "/api/v1/courses/" + courseId, session.accessToken());
            assertThat(deleteWithoutAction.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(deleteWithoutAction.body()).get("error").asString())
                    .isEqualTo("BUSINESS_RULE_VIOLATION");

            assertThat(get(client, "/api/v1/courses/" + courseId, session.accessToken()).statusCode()).isEqualTo(200);
            assertThat(fakeActivities.get(activityId).courseId()).isEqualTo(courseId);
            assertThat(fakeActivities.get(activityId).deletedAt()).isNull();
        }
    }

    @Test
    void deletingCourseWithUnlinkActionPublishesModulithEventAndUnlinksActivities() throws Exception {
        AuthSession session = registerAndLogin("Luis Desvincular", uniqueEmail("unlink"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            UUID courseId = createCourse(client, session.accessToken(), "Estadística");
            UUID activityId = fakeActivities.addActivity(session.userId(), courseId);

            HttpResponse<String> deleteRes = delete(
                    client,
                    "/api/v1/courses/" + courseId + "?activityAction=UNLINK",
                    session.accessToken()
            );
            assertThat(deleteRes.statusCode()).isEqualTo(204);

            awaitCondition(() -> fakeActivities.get(activityId).courseId() == null, 5000);
            assertThat(fakeActivities.get(activityId).deletedAt()).isNull();

            awaitCondition(() -> countCompletedCourseDeletedEvents(courseId) >= 1, 5000);
        }
    }

    @Test
    void deletingCourseWithDeleteActionPublishesModulithEventAndSoftDeletesActivities() throws Exception {
        AuthSession session = registerAndLogin("Eva Eliminar", uniqueEmail("cascade"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            UUID courseId = createCourse(client, session.accessToken(), "Historia del Arte");
            UUID activityId = fakeActivities.addActivity(session.userId(), courseId);

            HttpResponse<String> deleteRes = delete(
                    client,
                    "/api/v1/courses/" + courseId + "?activityAction=DELETE",
                    session.accessToken()
            );
            assertThat(deleteRes.statusCode()).isEqualTo(204);

            awaitCondition(() -> fakeActivities.get(activityId).deletedAt() != null, 5000);

            awaitCondition(() -> countCompletedCourseDeletedEvents(courseId) >= 1, 5000);
        }
    }

    private int countCompletedCourseDeletedEvents(UUID courseId) {
        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FROM event_publication
                WHERE event_type LIKE '%CourseDeletedEvent'
                  AND serialized_event LIKE ?
                  AND completion_date IS NOT NULL
                """,
                Integer.class,
                "%" + courseId + "%"
        );
        return count == null ? 0 : count;
    }

    private static void awaitCondition(BooleanSupplier condition, long timeoutMs) throws InterruptedException {
        long deadline = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < deadline) {
            if (condition.getAsBoolean()) {
                return;
            }
            Thread.sleep(50);
        }
        assertThat(condition.getAsBoolean()).isTrue();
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
            UUID userId = UUID.fromString(objectMapper.readTree(registerRes.body()).get("id").asString());

            HttpResponse<String> loginRes = postJson(client, "/api/v1/auth/login", null, """
                    {
                      "email": "%s",
                      "password": "%s"
                    }
                    """.formatted(email, password));
            assertThat(loginRes.statusCode()).isEqualTo(200);
            String accessToken = objectMapper.readTree(loginRes.body()).get("accessToken").asString();
            return new AuthSession(userId, accessToken);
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

    private record AuthSession(UUID userId, String accessToken) {
    }
}
