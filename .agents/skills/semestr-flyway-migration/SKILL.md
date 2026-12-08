---
name: semestr-flyway-migration
description: >-
  Use this skill when adding or modifying PostgreSQL 18 database tables,
  columns, constraints, or indexes via Flyway migrations in backend/.
---

# Semestr Flyway Migration Workflow (PostgreSQL 18)

Follow this runbook whenever changing the database schema in `backend/`.

## 1. Prerequisites Check

1. Check `backend/pom.xml` for `spring-boot-starter-flyway` and `flyway-database-postgresql`. If not yet present, add them before creating migrations and configure `spring.jpa.hibernate.ddl-auto: validate` in `backend/src/main/resources/application.yaml`.
2. Check existing migrations in `backend/src/main/resources/db/migration/` to pick the next sequential version number (`V1__...`, `V2__...`).
3. Never edit an already-applied migration once merged/shared; always create a new forward-only migration.

## 2. Naming Convention

- File path: `backend/src/main/resources/db/migration/V{N}__{snake_case_description}.sql`
- Example: `V1__init_mvp_schema.sql`, `V2__add_event_publication_table.sql`
- Use lowercase `snake_case` for all PostgreSQL table, column, constraint, and index names.

## 3. Semestr Schema Rules (PostgreSQL 18)

Every domain table (`users`, `courses`, `activities`, and future R2–R6 tables) must follow [docs/Requirements.md](../../../docs/Requirements.md) §6.3:

1. **Common columns:**
   ```sql
   id         UUID        PRIMARY KEY,
   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   deleted_at TIMESTAMPTZ
   ```
2. **Soft-delete-safe uniqueness:** Use **partial unique indexes** instead of plain `UNIQUE` constraints so deleted records do not block reuse:
   ```sql
   CREATE UNIQUE INDEX uq_users_email_active
       ON users (LOWER(email))
       WHERE deleted_at IS NULL;
   ```
3. **Required MVP indexes (§6.3):**
   - `activities (user_id, due_date) WHERE deleted_at IS NULL`
   - `activities (user_id, status) WHERE deleted_at IS NULL`
   - `activities (user_id, course_id) WHERE deleted_at IS NULL`
   - `courses (user_id) WHERE deleted_at IS NULL`
4. **Domain check constraints:**
   - `activities`: `CHECK (end_date IS NULL OR end_date >= due_date)` (RN-08)
   - Keep `status`, `type`, `priority`, `education_level` as `VARCHAR` with `CHECK` constraints (easier to evolve across R2–R6 than PostgreSQL `ENUM` types).
5. **Spring Modulith JPA Event Publication:** If using `spring-modulith-starter-jpa` with `ddl-auto: validate`, include the `event_publication` table in a Flyway migration (or enable Spring Modulith's schema initialization only in tests if appropriate; explicit Flyway DDL is preferred for production parity).

## 4. Validation

1. Run `./mvnw test` in `backend/` so Testcontainers starts `postgres:18`, executes all Flyway migrations from scratch, and validates JPA entity mappings (`ddl-auto: validate`).
2. Confirm `BackendApplicationTests` and repository tests pass with zero schema validation warnings or errors.
