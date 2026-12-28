package com.semestr.backend.activity;

import static org.assertj.core.api.Assertions.assertThat;

import com.semestr.backend.TestcontainersConfiguration;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import java.util.function.BooleanSupplier;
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
class ActivityIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void activityCrudLifecycleWithCourseAndUtcPersistence_CA01() throws Exception {
        AuthSession session = registerAndLogin("Lucía Actividades", uniqueEmail("crud"), "ClaveSegura123");
        UUID clientActivityId = UUID.randomUUID();

        try (var client = HttpClient.newHttpClient()) {
            UUID courseId = createCourse(client, session.accessToken(), "Algoritmos");

            HttpResponse<String> createRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "id": "%s",
                      "courseId": "%s",
                      "title": "Práctica calificada 2",
                      "description": "Grafos y árboles",
                      "type": "EXAMEN",
                      "dueDate": "2026-12-30T23:59:00Z",
                      "priority": "ALTA",
                      "remindBeforeMinutes": 1440
                    }
                    """.formatted(clientActivityId, courseId));
            assertThat(createRes.statusCode()).isEqualTo(201);
            assertThat(createRes.headers().firstValue("Location"))
                    .contains("/api/v1/activities/" + clientActivityId);

            JsonNode created = objectMapper.readTree(createRes.body());
            assertThat(created.get("id").asString()).isEqualTo(clientActivityId.toString());
            assertThat(created.get("courseId").asString()).isEqualTo(courseId.toString());
            assertThat(created.get("status").asString()).isEqualTo("PENDIENTE");
            assertThat(created.get("dueDate").asString()).isEqualTo("2026-12-30T23:59:00Z");

            // Duplicate client UUID returns 409
            HttpResponse<String> duplicateRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "id": "%s",
                      "title": "Duplicada",
                      "dueDate": "2026-12-30T23:59:00Z"
                    }
                    """.formatted(clientActivityId));
            assertThat(duplicateRes.statusCode()).isEqualTo(409);

            // Detail
            HttpResponse<String> getRes = get(client, "/api/v1/activities/" + clientActivityId, session.accessToken());
            assertThat(getRes.statusCode()).isEqualTo(200);
            assertThat(objectMapper.readTree(getRes.body()).get("title").asString()).isEqualTo("Práctica calificada 2");

            // List
            HttpResponse<String> listRes = get(client, "/api/v1/activities?page=0&size=10", session.accessToken());
            assertThat(listRes.statusCode()).isEqualTo(200);
            JsonNode page = objectMapper.readTree(listRes.body());
            assertThat(page.get("totalElements").asLong()).isEqualTo(1);
            assertThat(page.get("content").get(0).get("id").asString()).isEqualTo(clientActivityId.toString());

            // Partial PATCH clearing optional courseId & description
            HttpResponse<String> patchRes = patchJson(client, "/api/v1/activities/" + clientActivityId, session.accessToken(), """
                    {
                      "title": "Práctica final",
                      "courseId": null,
                      "description": null
                    }
                    """);
            assertThat(patchRes.statusCode()).isEqualTo(200);
            JsonNode patched = objectMapper.readTree(patchRes.body());
            assertThat(patched.get("title").asString()).isEqualTo("Práctica final");
            assertThat(patched.get("courseId").isNull()).isTrue();
            assertThat(patched.get("description").isNull()).isTrue();

            // Soft delete
            HttpResponse<String> deleteRes = delete(client, "/api/v1/activities/" + clientActivityId, session.accessToken());
            assertThat(deleteRes.statusCode()).isEqualTo(204);
            assertThat(get(client, "/api/v1/activities/" + clientActivityId, session.accessToken()).statusCode()).isEqualTo(404);
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities", session.accessToken()).body()).get("totalElements").asLong())
                    .isEqualTo(0);
        }
    }

    @Test
    void enforcesStrictUserIsolationAndCourseOwnership_CA04_RN02() throws Exception {
        AuthSession alice = registerAndLogin("Alice", uniqueEmail("alice"), "ClaveSegura123");
        AuthSession bob = registerAndLogin("Bob", uniqueEmail("bob"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            UUID aliceCourseId = createCourse(client, alice.accessToken(), "Cálculo Alice");

            // Bob cannot assign Alice's course (RN-02)
            HttpResponse<String> foreignCourseAssign = postJson(client, "/api/v1/activities", bob.accessToken(), """
                    {
                      "title": "Intento inválido",
                      "dueDate": "2026-12-30T23:59:00Z",
                      "courseId": "%s"
                    }
                    """.formatted(aliceCourseId));
            assertThat(foreignCourseAssign.statusCode()).isEqualTo(404);

            // Alice creates an activity
            HttpResponse<String> createRes = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Secreta de Alice",
                      "dueDate": "2026-12-30T23:59:00Z",
                      "courseId": "%s"
                    }
                    """.formatted(aliceCourseId));
            assertThat(createRes.statusCode()).isEqualTo(201);
            UUID aliceActivityId = UUID.fromString(objectMapper.readTree(createRes.body()).get("id").asString());

            // Bob cannot read, edit, or delete Alice's activity (CA-04)
            assertThat(get(client, "/api/v1/activities/" + aliceActivityId, bob.accessToken()).statusCode()).isEqualTo(404);
            assertThat(patchJson(client, "/api/v1/activities/" + aliceActivityId, bob.accessToken(), """
                    { "title": "Hack" }
                    """).statusCode()).isEqualTo(404);
            assertThat(delete(client, "/api/v1/activities/" + aliceActivityId, bob.accessToken()).statusCode()).isEqualTo(404);

            // Bob's list stays empty
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities", bob.accessToken()).body()).get("totalElements").asLong())
                    .isEqualTo(0);
        }
    }

    @Test
    void deletingCourseExecutesRealJpaCascadeUnlinkAndSoftDelete() throws Exception {
        AuthSession session = registerAndLogin("Carlos Cascada", uniqueEmail("cascade"), "ClaveSegura123");

        try (var client = HttpClient.newHttpClient()) {
            UUID unlinkCourseId = createCourse(client, session.accessToken(), "Curso Unlink");
            UUID unlinkActivityId = createActivity(client, session.accessToken(), unlinkCourseId, "Tarea Unlink");

            // Guard blocks deletion without activityAction
            HttpResponse<String> blocked = delete(client, "/api/v1/courses/" + unlinkCourseId, session.accessToken());
            assertThat(blocked.statusCode()).isEqualTo(400);

            // UNLINK clears course_id and preserves row
            HttpResponse<String> unlinkRes = delete(
                    client,
                    "/api/v1/courses/" + unlinkCourseId + "?activityAction=UNLINK",
                    session.accessToken()
            );
            assertThat(unlinkRes.statusCode()).isEqualTo(204);
            awaitCondition(() -> {
                String courseId = jdbcTemplate.queryForObject(
                        "SELECT course_id::text FROM activities WHERE id = ?",
                        String.class,
                        unlinkActivityId
                );
                return courseId == null;
            }, 5000);
            Timestamp unlinkDeletedAt = jdbcTemplate.queryForObject(
                    "SELECT deleted_at FROM activities WHERE id = ?",
                    Timestamp.class,
                    unlinkActivityId
            );
            assertThat(unlinkDeletedAt).isNull();

            // DELETE soft-deletes activities in DB
            UUID deleteCourseId = createCourse(client, session.accessToken(), "Curso Delete");
            UUID deleteActivityId = createActivity(client, session.accessToken(), deleteCourseId, "Tarea Delete");
            HttpResponse<String> deleteRes = delete(
                    client,
                    "/api/v1/courses/" + deleteCourseId + "?activityAction=DELETE",
                    session.accessToken()
            );
            assertThat(deleteRes.statusCode()).isEqualTo(204);
            awaitCondition(() -> {
                Timestamp deletedAt = jdbcTemplate.queryForObject(
                        "SELECT deleted_at FROM activities WHERE id = ?",
                        Timestamp.class,
                        deleteActivityId
                );
                return deletedAt != null;
            }, 5000);
        }
    }

    @Test
    void enforcesEndDateValidationAndComputesOverdueForRangesAndAllDay_CA08_RN08() throws Exception {
        AuthSession session = registerAndLogin("Diego Horarios", uniqueEmail("ca08"), "ClaveSegura123");
        Instant now = Instant.now();

        try (var client = HttpClient.newHttpClient()) {
            // RN-08: POST with endDate < dueDate returns 400
            HttpResponse<String> invalidCreate = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "title": "Examen inválido",
                      "type": "EXAMEN",
                      "dueDate": "%s",
                      "endDate": "%s"
                    }
                    """.formatted(now.plusSeconds(3600), now.plusSeconds(1800)));
            assertThat(invalidCreate.statusCode()).isEqualTo(400);
            assertThat(objectMapper.readTree(invalidCreate.body()).get("error").asString())
                    .isEqualTo("BUSINESS_RULE_VIOLATION");

            // CA-08: Exam started 30m ago and ending in 30m is NOT overdue
            HttpResponse<String> ongoingExamRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "title": "Examen en curso",
                      "type": "EXAMEN",
                      "dueDate": "%s",
                      "endDate": "%s"
                    }
                    """.formatted(now.minusSeconds(1800), now.plusSeconds(1800)));
            assertThat(ongoingExamRes.statusCode()).isEqualTo(201);
            JsonNode ongoingExam = objectMapper.readTree(ongoingExamRes.body());
            assertThat(ongoingExam.get("overdue").asBoolean()).isFalse();

            // RN-08: PATCH setting endDate < dueDate returns 400
            String examId = ongoingExam.get("id").asString();
            HttpResponse<String> invalidPatch = patchJson(client, "/api/v1/activities/" + examId, session.accessToken(), """
                    { "endDate": "%s" }
                    """.formatted(now.minusSeconds(3600)));
            assertThat(invalidPatch.statusCode()).isEqualTo(400);

            // Exam ended 10m ago IS overdue
            HttpResponse<String> endedExamRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "title": "Examen finalizado",
                      "type": "EXAMEN",
                      "dueDate": "%s",
                      "endDate": "%s"
                    }
                    """.formatted(now.minusSeconds(7200), now.minusSeconds(600)));
            assertThat(endedExamRes.statusCode()).isEqualTo(201);
            assertThat(objectMapper.readTree(endedExamRes.body()).get("overdue").asBoolean()).isTrue();

            // CA-08: All-day activity for today in user timezone is NOT overdue
            HttpResponse<String> allDayTodayRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "title": "Entrega hoy todo el día",
                      "allDay": true,
                      "dueDate": "%s"
                    }
                    """.formatted(now));
            assertThat(allDayTodayRes.statusCode()).isEqualTo(201);
            JsonNode allDayToday = objectMapper.readTree(allDayTodayRes.body());
            assertThat(allDayToday.get("allDay").asBoolean()).isTrue();
            assertThat(allDayToday.get("overdue").asBoolean()).isFalse();

            // CA-08: All-day activity from 2 days ago IS overdue
            HttpResponse<String> allDayPastRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "title": "Entrega vencida todo el día",
                      "allDay": true,
                      "dueDate": "%s"
                    }
                    """.formatted(now.minusSeconds(172800)));
            assertThat(allDayPastRes.statusCode()).isEqualTo(201);
            assertThat(objectMapper.readTree(allDayPastRes.body()).get("overdue").asBoolean()).isTrue();

            // PATCH switching exam to allDay and clearing endDate
            HttpResponse<String> switchAllDayRes = patchJson(client, "/api/v1/activities/" + examId, session.accessToken(), """
                    {
                      "allDay": true,
                      "endDate": null
                    }
                    """);
            assertThat(switchAllDayRes.statusCode()).isEqualTo(200);
            JsonNode switched = objectMapper.readTree(switchAllDayRes.body());
            assertThat(switched.get("allDay").asBoolean()).isTrue();
            assertThat(switched.get("endDate").isNull()).isTrue();
        }
    }

    @Test
    void completesReopensAndFiltersByStatusPreservingDueDate_CA02_CA03_RN05_RN07() throws Exception {
        AuthSession alice = registerAndLogin("Sofía Estados", uniqueEmail("status"), "ClaveSegura123");
        AuthSession bob = registerAndLogin("Marco Ajeno", uniqueEmail("other"), "ClaveSegura123");
        Instant pastDue = Instant.now().minusSeconds(7200).truncatedTo(java.time.temporal.ChronoUnit.SECONDS);

        try (var client = HttpClient.newHttpClient()) {
            HttpResponse<String> createRes = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Informe atrasado",
                      "dueDate": "%s"
                    }
                    """.formatted(pastDue));
            assertThat(createRes.statusCode()).isEqualTo(201);
            JsonNode created = objectMapper.readTree(createRes.body());
            String id = created.get("id").asString();
            assertThat(created.get("status").asString()).isEqualTo("PENDIENTE");
            assertThat(created.get("overdue").asBoolean()).isTrue();

            // Bob cannot complete or reopen Alice's activity (CA-04)
            assertThat(postJson(client, "/api/v1/activities/" + id + "/complete", bob.accessToken(), "").statusCode())
                    .isEqualTo(404);
            assertThat(postJson(client, "/api/v1/activities/" + id + "/reopen", bob.accessToken(), "").statusCode())
                    .isEqualTo(404);

            // Alice completes activity (CA-02, RN-05)
            HttpResponse<String> completeRes = postJson(client, "/api/v1/activities/" + id + "/complete", alice.accessToken(), "");
            assertThat(completeRes.statusCode()).isEqualTo(200);
            JsonNode completed = objectMapper.readTree(completeRes.body());
            assertThat(completed.get("status").asString()).isEqualTo("COMPLETADA");
            assertThat(completed.get("completedAt").isNull()).isFalse();
            assertThat(completed.get("overdue").asBoolean()).isFalse();

            // Status filter separates pending and completed
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities?status=PENDIENTE", alice.accessToken()).body())
                    .get("totalElements").asLong()).isEqualTo(0);
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities?status=COMPLETADA", alice.accessToken()).body())
                    .get("totalElements").asLong()).isEqualTo(1);

            // Alice reopens overdue activity (RN-07) -> keeps dueDate and becomes overdue again
            HttpResponse<String> reopenRes = postJson(client, "/api/v1/activities/" + id + "/reopen", alice.accessToken(), "");
            assertThat(reopenRes.statusCode()).isEqualTo(200);
            JsonNode reopened = objectMapper.readTree(reopenRes.body());
            assertThat(reopened.get("status").asString()).isEqualTo("PENDIENTE");
            assertThat(reopened.get("completedAt").isNull()).isTrue();
            assertThat(Instant.parse(reopened.get("dueDate").asString())).isEqualTo(pastDue);
            assertThat(reopened.get("overdue").asBoolean()).isTrue();
        }
    }

    @Test
    void supportsCombinableFiltersSearchPaginationSortAndArchivedCourseExclusion_VIS01_VIS05_VIS06() throws Exception {
        AuthSession alice = registerAndLogin("Elena Filtros", uniqueEmail("filter"), "ClaveSegura123");
        AuthSession bob = registerAndLogin("Omar Aislado", uniqueEmail("isolated"), "ClaveSegura123");
        Instant now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);

        try (var client = HttpClient.newHttpClient()) {
            UUID activeCourse = createCourse(client, alice.accessToken(), "Cálculo Vectorial");
            UUID archivedCourse = createCourse(client, alice.accessToken(), "Química Antiguo");

            // Activities for Alice
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Práctica 100%% derivadas",
                      "description": "Resolver integrales de línea",
                      "courseId": "%s",
                      "type": "TAREA",
                      "priority": "ALTA",
                      "dueDate": "%s"
                    }
                    """.formatted(activeCourse, now.plusSeconds(86400)));
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Examen vencido",
                      "description": "Tema de matrices",
                      "courseId": "%s",
                      "type": "EXAMEN",
                      "priority": "ALTA",
                      "dueDate": "%s"
                    }
                    """.formatted(activeCourse, now.minusSeconds(86400)));
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Tarea curso archivado",
                      "courseId": "%s",
                      "type": "TAREA",
                      "priority": "BAJA",
                      "dueDate": "%s"
                    }
                    """.formatted(archivedCourse, now.plusSeconds(172800)));
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Trámite personal sin curso",
                      "type": "OTRO",
                      "priority": "MEDIA",
                      "dueDate": "%s"
                    }
                    """.formatted(now.plusSeconds(259200)));

            // Activity for Bob (must never leak in Alice's search)
            postJson(client, "/api/v1/activities", bob.accessToken(), """
                    {
                      "title": "Integrales de Bob",
                      "dueDate": "%s"
                    }
                    """.formatted(now.plusSeconds(86400)));

            // Archive Alice's second course (CA-06)
            assertThat(patchJson(client, "/api/v1/courses/" + archivedCourse, alice.accessToken(), """
                    { "archived": true }
                    """).statusCode()).isEqualTo(200);

            // Default unfiltered returns all 4 of Alice's activities (§8)
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities", alice.accessToken()).body())
                    .get("totalElements").asLong()).isEqualTo(4);

            // include_archived_courses=false excludes archived course but keeps active + no-course
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities?include_archived_courses=false", alice.accessToken()).body())
                    .get("totalElements").asLong()).isEqualTo(3);

            // Combinable filters: course_id + type + priority
            JsonNode combined = objectMapper.readTree(get(
                    client,
                    "/api/v1/activities?course_id=" + activeCourse + "&type=TAREA&priority=ALTA",
                    alice.accessToken()
            ).body());
            assertThat(combined.get("totalElements").asLong()).isEqualTo(1);
            assertThat(combined.get("content").get(0).get("title").asString()).contains("derivadas");

            // Search q in description (case-insensitive) excludes Bob
            JsonNode searchDesc = objectMapper.readTree(get(client, "/api/v1/activities?q=INTEGRALES", alice.accessToken()).body());
            assertThat(searchDesc.get("totalElements").asLong()).isEqualTo(1);

            // Literal '%' search must not act as wildcard matching all rows
            JsonNode literalPercent = objectMapper.readTree(get(client, "/api/v1/activities?q=%25", alice.accessToken()).body());
            assertThat(literalPercent.get("totalElements").asLong()).isEqualTo(1);

            // Overdue filter
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities?overdue=true", alice.accessToken()).body())
                    .get("totalElements").asLong()).isEqualTo(1);
            assertThat(objectMapper.readTree(get(client, "/api/v1/activities?overdue=false", alice.accessToken()).body())
                    .get("totalElements").asLong()).isEqualTo(3);

            // Pagination + sort
            JsonNode paged = objectMapper.readTree(get(client, "/api/v1/activities?page=0&size=2&sort=dueDate,desc", alice.accessToken()).body());
            assertThat(paged.get("size").asInt()).isEqualTo(2);
            assertThat(paged.get("totalPages").asInt()).isEqualTo(2);
            assertThat(paged.get("content").get(0).get("title").asString()).isEqualTo("Trámite personal sin curso");

            // Validation errors for invalid range and sort
            assertThat(get(client, "/api/v1/activities?from=" + now.plusSeconds(3600) + "&to=" + now, alice.accessToken()).statusCode())
                    .isEqualTo(400);
            assertThat(get(client, "/api/v1/activities?sort=invalidField,asc", alice.accessToken()).statusCode())
                    .isEqualTo(400);
        }
    }

    @Test
    void quickCaptureWithOnlyTitleAndDueDateAppliesSafeDefaults_ACT10() throws Exception {
        AuthSession session = registerAndLogin("Paula Rápida", uniqueEmail("quick"), "ClaveSegura123");
        Instant futureDue = Instant.now().plusSeconds(86400).truncatedTo(java.time.temporal.ChronoUnit.SECONDS);

        try (var client = HttpClient.newHttpClient()) {
            // Minimal payload: only title and dueDate
            HttpResponse<String> createRes = postJson(client, "/api/v1/activities", session.accessToken(), """
                    {
                      "title": "Leer capítulo 4",
                      "dueDate": "%s"
                    }
                    """.formatted(futureDue));
            assertThat(createRes.statusCode()).isEqualTo(201);

            JsonNode created = objectMapper.readTree(createRes.body());
            assertThat(created.get("title").asString()).isEqualTo("Leer capítulo 4");
            assertThat(Instant.parse(created.get("dueDate").asString())).isEqualTo(futureDue);
            assertThat(created.get("type").asString()).isEqualTo("TAREA");
            assertThat(created.get("priority").asString()).isEqualTo("MEDIA");
            assertThat(created.get("allDay").asBoolean()).isFalse();
            assertThat(created.get("status").asString()).isEqualTo("PENDIENTE");
            assertThat(created.get("overdue").asBoolean()).isFalse();
            assertThat(created.get("courseId").isNull()).isTrue();
            assertThat(created.get("endDate").isNull()).isTrue();
            assertThat(created.get("description").isNull()).isTrue();
            assertThat(created.get("remindBeforeMinutes").isNull()).isTrue();

            // Appears immediately in activities list and range query
            JsonNode ranged = objectMapper.readTree(get(
                    client,
                    "/api/v1/activities?from=" + futureDue.minusSeconds(3600) + "&to=" + futureDue.plusSeconds(3600),
                    session.accessToken()
            ).body());
            assertThat(ranged.get("totalElements").asLong()).isEqualTo(1);

            // Missing title or dueDate returns 400 VALIDATION_ERROR
            assertThat(postJson(client, "/api/v1/activities", session.accessToken(), """
                    { "dueDate": "%s" }
                    """.formatted(futureDue)).statusCode()).isEqualTo(400);
            assertThat(postJson(client, "/api/v1/activities", session.accessToken(), """
                    { "title": "Sin fecha" }
                    """).statusCode()).isEqualTo(400);
        }
    }

    @Test
    void filtersActivitiesByCalendarDateRangeIncludingMultiDayAndAllDay_CA05() throws Exception {
        AuthSession alice = registerAndLogin("Alice Calendario", uniqueEmail("calalice"), "ClaveSegura123");
        AuthSession bob = registerAndLogin("Bob Calendario", uniqueEmail("calbob"), "ClaveSegura123");

        Instant rangeFrom = Instant.parse("2026-12-01T00:00:00Z");
        Instant rangeTo = Instant.parse("2026-12-31T23:59:59Z");

        try (var client = HttpClient.newHttpClient()) {
            UUID activeCourse = createCourse(client, alice.accessToken(), "Cálculo III");
            UUID archivedCourse = createCourse(client, alice.accessToken(), "Historia Archivada");

            // Excluded: completely before range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Antes del rango",
                      "dueDate": "2026-11-29T10:00:00Z",
                      "endDate": "2026-11-30T23:59:59Z"
                    }
                    """);

            // Excluded: completely after range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Después del rango",
                      "dueDate": "2027-01-01T00:00:00Z"
                    }
                    """);

            // Included: single-instant timed inside range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Entrega puntual diciembre",
                      "courseId": "%s",
                      "dueDate": "2026-12-10T15:00:00Z"
                    }
                    """.formatted(activeCourse));

            // Included: all_day inside range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Feriado entrega todo el día",
                      "dueDate": "2026-12-15T05:00:00Z",
                      "allDay": true
                    }
                    """);

            // Included: starts before range, ends inside range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Cruza inicio del rango",
                      "dueDate": "2026-11-28T10:00:00Z",
                      "endDate": "2026-12-02T12:00:00Z"
                    }
                    """);

            // Included: starts inside range, ends after range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Cruza fin del rango",
                      "dueDate": "2026-12-30T09:00:00Z",
                      "endDate": "2027-01-03T18:00:00Z"
                    }
                    """);

            // Included: spans the entire range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Proyecto todo el mes",
                      "dueDate": "2026-11-20T00:00:00Z",
                      "endDate": "2027-01-10T23:59:59Z"
                    }
                    """);

            // Soft-deleted inside range (must be excluded)
            HttpResponse<String> deletedCreate = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Eliminada en diciembre",
                      "dueDate": "2026-12-12T12:00:00Z"
                    }
                    """);
            String deletedId = objectMapper.readTree(deletedCreate.body()).get("id").asString();
            assertThat(delete(client, "/api/v1/activities/" + deletedId, alice.accessToken()).statusCode())
                    .isEqualTo(204);

            // Archived course activity inside range
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Entrega curso archivado",
                      "courseId": "%s",
                      "dueDate": "2026-12-20T18:00:00Z"
                    }
                    """.formatted(archivedCourse));
            assertThat(patchJson(client, "/api/v1/courses/" + archivedCourse, alice.accessToken(), """
                    { "archived": true }
                    """).statusCode()).isEqualTo(200);

            // Other user's activity inside range (CA-04 isolation)
            postJson(client, "/api/v1/activities", bob.accessToken(), """
                    {
                      "title": "Actividad de Bob",
                      "dueDate": "2026-12-10T15:00:00Z"
                    }
                    """);

            // Default (unfiltered include_archived_courses) returns 6 active activities for Alice
            String rangePath = "/api/v1/activities?from=" + rangeFrom + "&to=" + rangeTo + "&size=50";
            JsonNode allInRange = objectMapper.readTree(get(client, rangePath, alice.accessToken()).body());
            assertThat(allInRange.get("totalElements").asLong()).isEqualTo(6);
            assertThat(extractTitles(allInRange)).containsExactlyInAnyOrder(
                    "Entrega puntual diciembre",
                    "Feriado entrega todo el día",
                    "Cruza inicio del rango",
                    "Cruza fin del rango",
                    "Proyecto todo el mes",
                    "Entrega curso archivado"
            );

            // include_archived_courses=false excludes archived course (CA-06)
            JsonNode withoutArchived = objectMapper.readTree(get(
                    client,
                    rangePath + "&include_archived_courses=false",
                    alice.accessToken()
            ).body());
            assertThat(withoutArchived.get("totalElements").asLong()).isEqualTo(5);
            assertThat(extractTitles(withoutArchived)).containsExactlyInAnyOrder(
                    "Entrega puntual diciembre",
                    "Feriado entrega todo el día",
                    "Cruza inicio del rango",
                    "Cruza fin del rango",
                    "Proyecto todo el mes"
            );

            // Verify partial expression index from V7 migration exists in PostgreSQL
            Integer indexCount = jdbcTemplate.queryForObject(
                    """
                    SELECT COUNT(*)
                    FROM pg_indexes
                    WHERE tablename = 'activities'
                      AND indexname = 'idx_activities_user_effective_end_active'
                    """,
                    Integer.class
            );
            assertThat(indexCount).isEqualTo(1);
        }
    }

    @Test
    void returnsTodayActivitiesAndWeeklySummaryRespectingTimezoneAndIsolation_CA09() throws Exception {
        AuthSession alice = registerAndLogin("Alice Hoy", uniqueEmail("todayalice"), "ClaveSegura123");
        AuthSession bob = registerAndLogin("Bob Hoy", uniqueEmail("todaybob"), "ClaveSegura123");

        java.time.ZoneId limaZone = java.time.ZoneId.of("America/Lima");
        Instant now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
        java.time.LocalDate todayLima = now.atZone(limaZone).toLocalDate();
        Instant startOfTodayLima = todayLima.atStartOfDay(limaZone).toInstant();
        Instant startOfTomorrowLima = todayLima.plusDays(1).atStartOfDay(limaZone).toInstant();
        Instant startOfYesterdayLima = todayLima.minusDays(1).atStartOfDay(limaZone).toInstant();

        try (var client = HttpClient.newHttpClient()) {
            UUID activeCourse = createCourse(client, alice.accessToken(), "Física II");
            UUID archivedCourse = createCourse(client, alice.accessToken(), "Curso Archivado");

            // 1. Overdue timed (2 hours ago)
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Atrasada con hora",
                      "courseId": "%s",
                      "dueDate": "%s"
                    }
                    """.formatted(activeCourse, now.minusSeconds(7200)));

            // 2. Overdue all_day (yesterday in Lima)
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Atrasada todo el día",
                      "dueDate": "%s",
                      "allDay": true
                    }
                    """.formatted(startOfYesterdayLima));

            // 3. Today upcoming timed (end of day Lima, strictly >= now)
            Instant todayLater = startOfTomorrowLima.minusSeconds(60);
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Entrega de hoy",
                      "courseId": "%s",
                      "dueDate": "%s"
                    }
                    """.formatted(activeCourse, todayLater));

            // 4. Today all_day
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Todo el día hoy",
                      "dueDate": "%s",
                      "allDay": true
                    }
                    """.formatted(startOfTodayLima));

            // 5. Multi-day spanning yesterday..tomorrow (not overdue, appears in today)
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Proyecto multi-día vigente",
                      "dueDate": "%s",
                      "endDate": "%s"
                    }
                    """.formatted(startOfYesterdayLima.plusSeconds(3600), startOfTomorrowLima.plusSeconds(3600)));

            // 6. Tomorrow upcoming (counted in pendingCount only)
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Entrega mañana",
                      "dueDate": "%s"
                    }
                    """.formatted(startOfTomorrowLima.plusSeconds(3600)));

            // 7. Completed this week (counts in completedThisWeekCount)
            HttpResponse<String> compThisWeekRes = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Completada esta semana",
                      "dueDate": "%s"
                    }
                    """.formatted(todayLater));
            String compThisWeekId = objectMapper.readTree(compThisWeekRes.body()).get("id").asString();
            assertThat(postJson(client, "/api/v1/activities/" + compThisWeekId + "/complete", alice.accessToken(), "{}")
                    .statusCode()).isEqualTo(200);

            // 8. Completed 10 days ago (must NOT count in completedThisWeekCount)
            HttpResponse<String> compOldRes = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Completada semana pasada",
                      "dueDate": "%s"
                    }
                    """.formatted(now.minusSeconds(12 * 86400L)));
            String compOldId = objectMapper.readTree(compOldRes.body()).get("id").asString();
            assertThat(postJson(client, "/api/v1/activities/" + compOldId + "/complete", alice.accessToken(), "{}")
                    .statusCode()).isEqualTo(200);
            jdbcTemplate.update(
                    "UPDATE activities SET completed_at = ? WHERE id = ?",
                    Timestamp.from(now.minusSeconds(10 * 86400L)),
                    UUID.fromString(compOldId)
            );

            // 9. Soft-deleted activity (excluded everywhere)
            HttpResponse<String> deletedRes = postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Borrada hoy",
                      "dueDate": "%s"
                    }
                    """.formatted(todayLater));
            String deletedId = objectMapper.readTree(deletedRes.body()).get("id").asString();
            assertThat(delete(client, "/api/v1/activities/" + deletedId, alice.accessToken()).statusCode())
                    .isEqualTo(204);

            // 10. Archived course pending activity (excluded by default, included with flag)
            postJson(client, "/api/v1/activities", alice.accessToken(), """
                    {
                      "title": "Hoy curso archivado",
                      "courseId": "%s",
                      "dueDate": "%s"
                    }
                    """.formatted(archivedCourse, todayLater));
            assertThat(patchJson(client, "/api/v1/courses/" + archivedCourse, alice.accessToken(), """
                    { "archived": true }
                    """).statusCode()).isEqualTo(200);

            // Other user's activity (CA-04 isolation)
            postJson(client, "/api/v1/activities", bob.accessToken(), """
                    {
                      "title": "Hoy de Bob",
                      "dueDate": "%s"
                    }
                    """.formatted(todayLater));

            // Default: exclude archived courses
            HttpResponse<String> todayRes = get(client, "/api/v1/activities/today", alice.accessToken());
            assertThat(todayRes.statusCode()).isEqualTo(200);
            JsonNode payload = objectMapper.readTree(todayRes.body());
            assertThat(payload.get("timezone").asString()).isEqualTo("America/Lima");
            assertThat(payload.get("date").asString()).isEqualTo(todayLima.toString());

            JsonNode summary = payload.get("summary");
            assertThat(summary.get("overdueCount").asLong()).isEqualTo(2);
            assertThat(summary.get("todayCount").asLong()).isEqualTo(3);
            assertThat(summary.get("pendingCount").asLong()).isEqualTo(6);
            assertThat(summary.get("completedThisWeekCount").asLong()).isEqualTo(1);

            assertThat(extractTitlesFromArray(payload.get("overdue"))).containsExactlyInAnyOrder(
                    "Atrasada con hora",
                    "Atrasada todo el día"
            );
            assertThat(extractTitlesFromArray(payload.get("today"))).containsExactlyInAnyOrder(
                    "Entrega de hoy",
                    "Todo el día hoy",
                    "Proyecto multi-día vigente"
            );

            // include_archived_courses=true includes archived course item
            JsonNode withArchived = objectMapper.readTree(
                    get(client, "/api/v1/activities/today?include_archived_courses=true", alice.accessToken()).body()
            );
            assertThat(withArchived.get("summary").get("todayCount").asLong()).isEqualTo(4);
            assertThat(withArchived.get("summary").get("pendingCount").asLong()).isEqualTo(7);

            // Verify partial index from V8 migration exists
            Integer indexCount = jdbcTemplate.queryForObject(
                    """
                    SELECT COUNT(*)
                    FROM pg_indexes
                    WHERE tablename = 'activities'
                      AND indexname = 'idx_activities_user_completed_at_active'
                    """,
                    Integer.class
            );
            assertThat(indexCount).isEqualTo(1);
        }
    }

    private static java.util.List<String> extractTitlesFromArray(JsonNode arrayNode) {
        java.util.List<String> titles = new java.util.ArrayList<>();
        for (JsonNode item : arrayNode) {
            titles.add(item.get("title").asString());
        }
        return titles;
    }

    private static java.util.List<String> extractTitles(JsonNode pagedResponse) {
        java.util.List<String> titles = new java.util.ArrayList<>();
        for (JsonNode item : pagedResponse.get("content")) {
            titles.add(item.get("title").asString());
        }
        return titles;
    }

    private UUID createCourse(HttpClient client, String token, String name) throws Exception {
        HttpResponse<String> res = postJson(client, "/api/v1/courses", token, """
                { "name": "%s" }
                """.formatted(name));
        assertThat(res.statusCode()).isEqualTo(201);
        return UUID.fromString(objectMapper.readTree(res.body()).get("id").asString());
    }

    private UUID createActivity(HttpClient client, String token, UUID courseId, String title) throws Exception {
        HttpResponse<String> res = postJson(client, "/api/v1/activities", token, """
                {
                  "title": "%s",
                  "courseId": "%s",
                  "dueDate": "%s"
                }
                """.formatted(title, courseId, Instant.parse("2026-12-30T23:59:00Z")));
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

    private record AuthSession(String accessToken) {
    }
}
