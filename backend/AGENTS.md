# Semestr Backend — Agent Guidelines

This file applies to `backend/` (`com.semestr:backend`, base package `com.semestr.backend`).

## Tech Stack Specifics (Spring Boot 4.2 + Spring Modulith 2.2)

- **Java 21 LTS** with **Spring Boot 4.2.0**, **Spring Modulith 2.2.0** (GA), **Flyway 12**, **OAuth2 Resource Server (Nimbus JWT)**, and **Maven Wrapper (`./mvnw`)**.
- **Spring Boot 4 / Jackson 3 rules** (do not revert to Boot 3 APIs):
  - Web MVC: `spring-boot-starter-webmvc` / `spring-boot-starter-webmvc-test`
  - Flyway: `spring-boot-starter-flyway` + `org.flywaydb:flyway-database-postgresql` (both required for PostgreSQL 18)
  - JWT: `spring-boot-starter-oauth2-resource-server` (Nimbus JOSE+JWT — zero Jackson 2/3 conflicts, microservices-ready)
  - JSON: Spring Boot 4 uses **Jackson 3** (`tools.jackson.*`); prefer Java 21 `record` over Lombok `@Builder`/`@Jacksonized`
  - Testcontainers 2.x: `org.testcontainers:testcontainers-postgresql`, `org.testcontainers:testcontainers-junit-jupiter`, and `org.testcontainers.postgresql.PostgreSQLContainer`
  - OpenAPI: `org.springdoc:springdoc-openapi-starter-webmvc-ui:3.2.1`

## Modular Monolith + Hexagonal Architecture (Microservices-Ready)

Each direct child package of `com.semestr.backend` is a Spring Modulith application module (`auth`, `user`, `course`, `activity`, `calendar`, plus `shared` as `Type.OPEN`).

Inside every domain module, follow **Hexagonal Architecture (Ports & Adapters)**:

```text
com.semestr.backend.<module>/
├── package-info.java                       # @ApplicationModule(displayName = "...")
├── api/
│   ├── package-info.java                   # @NamedInterface("api") — ONLY public module surface
│   └── <PublicEventOrContract>.java        # Records / narrow read ports / domain events
├── domain/                                 # PURE Java 21 (ZERO Spring, JPA, Servlet, Jackson imports)
│   ├── model/                              # Aggregates, entities, value objects, domain rules (RN-xx)
│   └── port/
│       ├── in/                             # Inbound ports (UseCase interfaces)
│       └── out/                            # Outbound ports (Repository / Gateway interfaces)
├── application/                            # Use case implementations, orchestration, DTO mapping
└── infrastructure/                         # Framework adapters (encapsulated)
    ├── adapter/
    │   ├── in/web/                         # @RestController (/api/v1/...) & web request/response records
    │   ├── in/event/                       # @ApplicationModuleListener reacting to other modules' events
    │   └── out/persistence/                # @Entity JPA models, Spring Data repositories, port.out adapters
    └── config/                             # Module Spring wiring if needed
```

### Microservices-Readiness Rules (Enforced by `ModularityTests` + `HexagonalArchitectureTests`)
1. **Strict module boundary:** Other modules may ONLY import types in `<module>.api` (`@NamedInterface("api")`) or `shared`. Never access another module's `domain`, `application`, or `infrastructure`.
2. **Pure domain:** `..domain..` must have zero dependencies on Spring, JPA, Servlet, or Jackson.
3. **No cross-module JPA joins:** Each module owns its database tables. Reference entities in other modules strictly by `UUID` (e.g., `UUID userId`, `UUID courseId`), never `@ManyToOne` across module boundaries.
4. **Transactional Outbox for async coupling:** Publish cross-module domain events via Spring Modulith's event publication registry (`event_publication` table in `V1__init_event_publication.sql`), so extracting a module to Kafka/RabbitMQ later only swaps the messaging adapter.
5. **Injectable UTC clock:** Inject `java.time.Clock` (`Clock.systemUTC()` from `shared`) instead of calling `Instant.now()` directly in domain/application logic.

## Persistence & Flyway Conventions

- `spring.jpa.open-in-view: false` and `spring.jpa.hibernate.ddl-auto: validate` are enforced in `application.yaml`.
- All schema changes live in `src/main/resources/db/migration/V{n}__{description}.sql`.
- JPA `@Entity` classes live ONLY in `..infrastructure.adapter.out.persistence..` and must never use Lombok `@Data`.
- Every domain table has `id UUID PRIMARY KEY`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, and partial unique indexes `WHERE deleted_at IS NULL`.
- Validate `user_id` ownership on every query (`findByIdAndUserIdAndDeletedAtIsNull`).

## API & Error Format (`/api/v1`)

`GlobalExceptionHandler` in `shared` translates domain and validation exceptions into the standard Spanish `ApiErrorResponse`:

```json
{
  "timestamp": "2026-10-25T14:30:00Z",
  "status": 400,
  "error": "VALIDATION_ERROR",
  "message": "El título es obligatorio",
  "path": "/api/v1/activities"
}
```

- Controllers live in `<module>.infrastructure.adapter.in.web`, validate inputs with `@Valid`, delegate to `<module>.domain.port.in` use cases, and never expose JPA entities.

## Observability & Structured Logging (Render-Ready)

- **HTTP correlation & MDC:** `RequestCorrelationLoggingFilter` propagates or generates a sanitized `X-Request-Id` header, populates MDC (`requestId` and `userId` via `UserMdcEnrichmentFilter`), logs one summary line (`http_request method=... path=... status=... durationMs=...`) for all non-health endpoints, and clears MDC in `finally`.
- **Render JSON output:** `application-staging.yaml` and `application-prod.yaml` enable `logging.structured.format.console: ecs` (Spring Boot 4 native ECS JSON) for filtering by `requestId`, `userId`, `status`, or event name in Render.
- **Event naming & levels:**
  - Use `snake_case` event names with `key=value` fields (e.g. `course_created userId={} courseId={}`).
  - `INFO`: successful business events and `2xx/3xx` HTTP requests.
  - `WARN`: `4xx` API/security errors, invalid credentials, rate-limit hits, or token reuse detection.
  - `ERROR`: unexpected `5xx` exceptions (with stacktrace in `GlobalExceptionHandler`).
- **Strict boundaries:** never import SLF4J in `..domain..` (pure Java), and never log passwords, JWTs, refresh tokens, ICS tokens, `Authorization` headers, or raw email addresses.

## Testing & Verification

- Run `./mvnw test` from `backend/`.
- Architecture tests (`ModularityTests` + `HexagonalArchitectureTests`) run on every test execution.
- Integration tests import `TestcontainersConfiguration` (`postgres:18` via `@ServiceConnection`).
- Target **>= 80% test coverage on domain/application services** (`RNF-14`, aligned with SonarQube Quality Gate) and explicitly test cross-user isolation (`CA-04`).
