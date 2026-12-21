package com.semestr.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StagingReadinessIntegrationTests {

    @LocalServerPort
    private int port;

    @Test
    void healthAndOpenApiEndpointsArePubliclyAccessible() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var healthResponse = client.send(
                    HttpRequest.newBuilder(URI.create(url("/actuator/health"))).GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(healthResponse.statusCode()).isEqualTo(200);
            assertThat(healthResponse.body()).contains("\"UP\"");

            var openApiResponse = client.send(
                    HttpRequest.newBuilder(URI.create(url("/v3/api-docs")))
                            .header("X-Request-Id", "staging-smoke-001")
                            .GET()
                            .build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertThat(openApiResponse.statusCode()).isEqualTo(200);
            assertThat(openApiResponse.body()).contains("\"openapi\"");
            assertThat(openApiResponse.headers().firstValue("X-Request-Id"))
                    .contains("staging-smoke-001");
        }
    }

    @Test
    void corsAllowsConfiguredFrontendOriginAndRejectsUnknownOrigin() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var allowedPreflight = client.send(
                    HttpRequest.newBuilder(URI.create(url("/v3/api-docs")))
                            .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
                            .header("Origin", "http://localhost:5173")
                            .header("Access-Control-Request-Method", "GET")
                            .build(),
                    HttpResponse.BodyHandlers.discarding()
            );
            assertThat(allowedPreflight.statusCode()).isEqualTo(200);
            assertThat(allowedPreflight.headers().firstValue("Access-Control-Allow-Origin"))
                    .contains("http://localhost:5173");

            var loginPreflight = client.send(
                    HttpRequest.newBuilder(URI.create(url("/api/v1/auth/login")))
                            .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
                            .header("Origin", "http://localhost:5173")
                            .header("Access-Control-Request-Method", "POST")
                            .header("Access-Control-Request-Headers", "content-type,authorization,x-semestr-retry")
                            .build(),
                    HttpResponse.BodyHandlers.discarding()
            );
            assertThat(loginPreflight.statusCode()).isEqualTo(200);
            assertThat(loginPreflight.headers().firstValue("Access-Control-Allow-Origin"))
                    .contains("http://localhost:5173");

            var deniedPreflight = client.send(
                    HttpRequest.newBuilder(URI.create(url("/v3/api-docs")))
                            .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
                            .header("Origin", "https://unauthorized.example.com")
                            .header("Access-Control-Request-Method", "GET")
                            .build(),
                    HttpResponse.BodyHandlers.discarding()
            );
            assertThat(deniedPreflight.headers().firstValue("Access-Control-Allow-Origin")).isEmpty();
        }
    }

    @Test
    void protectedApiEndpointRequiresAuthentication() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var response = client.send(
                    HttpRequest.newBuilder(URI.create(url("/api/v1/activities"))).GET().build(),
                    HttpResponse.BodyHandlers.discarding()
            );
            assertThat(response.statusCode()).isIn(401, 403);
        }
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }
}
