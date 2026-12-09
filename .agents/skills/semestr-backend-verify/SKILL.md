---
name: semestr-backend-verify
description: >-
  Use this skill when verifying backend changes in backend/: compiling with
  Maven, running unit tests, Spring Modulith boundary verification, and
  PostgreSQL 18 Testcontainers integration tests.
---

# Semestr Backend Verification Runbook

Run this verification checklist before marking any `backend/` task complete.

## 1. Environment Sanity Check

Verify Java 21 and Docker (required for Testcontainers `postgres:18`):

```bash
java -version
docker info --format '{{.ServerVersion}}'
```

Ensure `backend/compose.yaml` and `backend/src/test/java/com/semestr/backend/TestcontainersConfiguration.java` both use `postgres:18` (never `:latest`).

## 2. Compile & Test

From `backend/`:

```bash
# Full compile + unit tests + Spring Modulith verification + Testcontainers integration tests
./mvnw test
```

For targeted faster iteration during development:

```bash
# Run a single test class
./mvnw test -Dtest=ModularityTests

# Compile main + test sources only
./mvnw test-compile
```

## 3. Quality & Requirements Checklist

Confirm all of the following for the vertical slice being verified:

- [ ] `ApplicationModules.of(BackendApplication.class).verify()` passes with zero illegal cross-module dependencies.
- [ ] All Flyway migrations apply cleanly on an empty `postgres:18` container and Hibernate `ddl-auto: validate` succeeds.
- [ ] Service/domain unit test coverage meets the **>= 80%** target (`RNF-14`, SonarQube Quality Gate).
- [ ] Cross-user data isolation (`CA-04`) is explicitly tested for every new endpoint.
- [ ] No secrets, `.env` files, or `.idea/` workspace files are staged for commit (`git status`).
