---
name: semestr-modulith-module
description: >-
  Use this skill when creating a new Spring Modulith domain module or adding
  features to an existing module under backend/src/main/java/com/semestr/backend/
  (such as auth, user, course, activity, calendar, or future R2-R6 modules).
---

# Semestr Spring Modulith + Hexagonal Module Workflow

Follow this procedure when creating or extending any domain module in `backend/`.

## 1. Check Requirements First

1. Read the relevant section in [docs/Requirements.md](../../../docs/Requirements.md) (MVP modules in §4 and §6; evolution hooks in §8).
2. Confirm the module belongs to the requested release (default: R1 MVP). Do not implement R2–R6 fields/tables early unless explicitly requested, but preserve §8 extensibility hooks.

## 2. Hexagonal Package Layout Inside Spring Modulith

Place all code under `com.semestr.backend.<module>`:

```text
com.semestr.backend.<module>/
├── package-info.java                       # @ApplicationModule(displayName = "...")
├── api/
│   ├── package-info.java                   # @NamedInterface("api") — ONLY public module API
│   └── <EventOrPublicPort>.java            # Published domain events & narrow inter-module contracts
├── domain/                                 # PURE Java 21 (zero Spring/JPA/Servlet/Jackson imports)
│   ├── model/                              # Domain aggregates/entities, value objects, RN-xx rules
│   └── port/
│       ├── in/                             # Inbound use case interfaces
│       └── out/                            # Outbound repository/gateway interfaces
├── application/                            # Use case services implementing port.in
└── infrastructure/                         # Adapters (encapsulated from other modules)
    ├── adapter/
    │   ├── in/web/                         # @RestController (/api/v1/...) + web DTO records
    │   ├── in/event/                       # @ApplicationModuleListener for cross-module events
    │   └── out/persistence/                # @Entity JPA classes, Spring Data repos, persistence adapters
    └── config/                             # Module bean wiring (optional)
```

- `com.semestr.backend.shared` is `@ApplicationModule(type = Type.OPEN)` — keep it free of domain business logic.
- Never import another module's `domain`, `application`, or `infrastructure` packages. Cross-module calls use `<other>.api` contracts or Spring Modulith persisted events (`@ApplicationModuleListener`).
- **Microservices-ready persistence:** Never create JPA `@ManyToOne`/`@OneToMany` references to another module's `@Entity`. Store foreign references as `UUID` (e.g., `UUID userId`, `UUID courseId`).

## 3. Mandatory Domain & Security Invariants

- **Ownership (RNF-04, CA-04):** Every query and mutation filters by authenticated `user_id` (`findByIdAndUserIdAndDeletedAtIsNull`). Cross-user access returns `404` or `403`.
- **UUIDs & Soft Delete (RNF-19):** Primary keys are `UUID`. Queries exclude `deleted_at IS NOT NULL`.
- **UTC Timestamps (RNF-15):** Use `Instant` + injected `java.time.Clock` (UTC). Never rely on server local timezone.
- **Calculated States (RN-04):** Never persist `overdue`/`atrasada`; compute dynamically in domain logic from `status`, `due_date`, `end_date`, `all_day`, and user timezone.
- **Account Privacy Hooks (PRV-01, PRV-02):** Wire new domain modules into user export and hard-delete account deletion via domain events (`UserAccountDeletedEvent`) or export contracts.
- **Structured Audit Logging:** Emit `snake_case` `INFO`/`WARN` audit logs (`<module>_<action>_<outcome> userId={} ...`) in `application/` or `infrastructure/` (never in `domain/`). Rely on `RequestCorrelationLoggingFilter` + `UserMdcEnrichmentFilter` for `requestId`/`userId` MDC, and never log secrets, tokens, or raw emails.

## 4. Tests & Verification

1. Add fast, framework-free unit tests for `domain/` and `application/` rules (`RN-xx`).
2. Add an integration test importing `TestcontainersConfiguration` (`postgres:18`) covering happy path, validation errors, and cross-user isolation (`CA-04`).
3. Run `./mvnw test` inside `backend/` and confirm `ModularityTests`, `HexagonalArchitectureTests`, and all module tests pass.
