package com.semestr.backend.calendar;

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
import org.springframework.test.context.TestPropertySource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@TestPropertySource(properties = {
        "app.security.calendar-rate-limit.max-requests=3",
        "app.security.calendar-rate-limit.window-seconds=60"
})
class CalendarRateLimitIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void enforcesRateLimitWithRetryAfterAndRedactedPath_RNF21() throws Exception {
        String fakeToken = "FakeTokenForRateLimitTesting1234567890abcde";
        String path = "/api/v1/calendar/" + fakeToken + ".ics";

        try (var client = HttpClient.newHttpClient()) {
            for (int i = 0; i < 3; i++) {
                HttpResponse<String> res = client.send(
                        HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                                .header("Accept", "text/calendar")
                                .GET()
                                .build(),
                        HttpResponse.BodyHandlers.ofString()
                );
                assertThat(res.statusCode()).isEqualTo(404);
            }

            HttpResponse<String> limited = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                            .header("Accept", "text/calendar")
                            .GET()
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(limited.statusCode()).isEqualTo(429);
            assertThat(limited.headers().firstValue("Retry-After")).isPresent();
            assertThat(limited.headers().firstValue("Content-Type").orElse("")).contains("application/json");
            assertThat(limited.body()).doesNotContain(fakeToken);

            JsonNode body = objectMapper.readTree(limited.body());
            assertThat(body.get("error").asString()).isEqualTo("TOO_MANY_REQUESTS");
            assertThat(body.get("path").asString()).isEqualTo("/api/v1/calendar/[REDACTED].ics");
        }
    }
}
