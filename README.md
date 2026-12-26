# Semestr

Aplicación de agenda académica para estudiantes de educación superior y posgrado.

## Arquitectura del monorepo

```text
Semestr/
├── backend/          # API REST modular (Spring Boot 4.2 + Spring Modulith 2.2 + Java 21 + PostgreSQL 18)
├── web/              # Cliente web (React 19.3 + TypeScript 6 + Vite 8 + Tailwind CSS v4 + i18n)
├── mobile/           # Cliente móvil (Flutter 3.50 + Dart 3.14) — planificado (Etapa 3)
├── qa/               # Suites funcionales (Playwright) y de rendimiento (JMeter) — planificado
├── .github/          # Workflows de CI/CD en GitHub Actions
├── docs/             # Requerimientos, arquitectura y guías de desarrollo
│   ├── Requirements.md
│   └── MCP.md
├── docker-compose.yml # Stack local completo (PostgreSQL 18 + Backend + Web)
├── .agents/          # Skills y configuración de plugins/MCP para agentes de IA
└── AGENTS.md         # Reglas y convenciones del proyecto para agentes
```

## Stack del proyecto

- **Backend (`backend/`):** Java 21 LTS, Spring Boot 4.2.0 (`webmvc`, `data-jpa`, `flyway`, `oauth2-resource-server`, `security`, `validation`, `actuator`), Spring Modulith 2.2.0 GA (Arquitectura Hexagonal / Puertos y Adaptadores, lista para microservicios), PostgreSQL 18 (Docker Compose + Testcontainers 2.x), `springdoc-openapi-starter-webmvc-ui` 3.2.1, Maven Wrapper (`./mvnw`).
- **Web (`web/`):** React 19.3.x, TypeScript 6.x, Vite 8.x (Rolldown), Tailwind CSS v4, React Router 7, TanStack Query 5, React Hook Form + Zod, `i18next` (es) y Vitest (Node.js `>= 22.12.0`, objetivo 24/26 LTS).
- **Móvil (`mobile/`, Etapa 3):** Flutter 3.50.x con Dart 3.14.

## Inicio rápido con Docker Compose (Stack completo)

Requisito: Docker con Compose v2 (no requiere crear `.env`).

```bash
# Levantar PostgreSQL 18 + Backend + Web
docker compose up --build

# O en segundo plano
docker compose up -d --build

# Ver logs del backend
docker compose logs -f backend

# Detener servicios (conserva datos en volumen postgres_data)
docker compose down

# Detener y reiniciar la base de datos desde cero
docker compose down -v

# Levantar solo BD + Backend si desarrollas la web con hot reload (cd web && npm run dev)
docker compose up -d postgres backend
```

Servicios locales:
- **Web:** `http://localhost:5173`
- **API REST:** `http://localhost:8080/api/v1`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **PostgreSQL 18:** `localhost:5432` (`semestr` / `semestr` / `secret`)

## Inicio rápido (Backend)

Requisitos: Java 21 y Docker (para PostgreSQL vía Docker Compose / Testcontainers).

```bash
cd backend

# Ejecutar pruebas + reporte de cobertura JaCoCo (incluye Testcontainers PostgreSQL 18)
./mvnw verify

# Construir imagen Docker local
docker build -t semestr-backend:local .

# Iniciar el backend en local (arranca PostgreSQL 18 automáticamente vía compose.yaml)
./mvnw spring-boot:run
```

## Inicio rápido (Web)

Requisitos: Node.js `>= 22.12.0` (recomendado Node 24 LTS / npm 11+; si el sistema usa npm 9, instalar con `npx --yes npm@11 install`).

```bash
cd web
npm install
npm run dev

# Verificación (lint, typecheck, pruebas Vitest y build Vite 8)
npm run lint && npm run typecheck && npm run test && npm run build
```

## Gestión y CI/CD

- **Gestión de proyecto:** Jira (épicas R1–R6, trazabilidad en ramas/commits/PRs).
- **CI/CD Backend:** [.github/workflows/backend-ci.yml](.github/workflows/backend-ci.yml) — pruebas unitarias/arquitectura/integración + JaCoCo → SonarQube → seguridad OWASP → imagen Docker → pruebas funcionales Playwright → pruebas de rendimiento JMeter → despliegue (**Render** backend + **Neon** PostgreSQL 18 + **Vercel** web).
- **CI/CD Web:** [.github/workflows/web-ci.yml](.github/workflows/web-ci.yml) — lint, typecheck, pruebas unitarias Vitest y build de producción Vite 8 (`Web CI Gate`).

Swagger UI (una vez levantado el servidor): `http://localhost:8080/swagger-ui.html`

## Observabilidad y logs (Local y Render)

- **Correlación de peticiones (`X-Request-Id`):** cada petición HTTP recibe o propaga una cabecera `X-Request-Id` (sanitizada) y puebla el contexto MDC (`requestId` y `userId` cuando existe JWT válido), excluyendo `/actuator/health` del log resumen HTTP para no saturar los registros de Render.
- **Formato por entorno:**
  - **Local:** consola legible con `[req:<requestId>] [user:<userId>]`.
  - **Staging / Producción (Render):** JSON estructurado ECS nativo de Spring Boot 4 (`logging.structured.format.console: ecs`). En Render se puede filtrar por `requestId`, `userId`, `status` o por eventos como `http_request`, `auth_login_success`, `auth_refresh_reuse_detected` y `api_error`.
- **Seguridad en logs:** está prohibido registrar contraseñas, tokens JWT/refresh/ICS, cabecera `Authorization` o correos en claro.

## Documentación clave

- [docs/Requirements.md](docs/Requirements.md) — Requerimientos funcionales, no funcionales, modelo de datos y roadmap (R1–R6).
- [AGENTS.md](AGENTS.md) — Convenciones de arquitectura, dominio y calidad del repositorio.
- [backend/AGENTS.md](backend/AGENTS.md) — Reglas específicas para el backend Spring Boot 4 + Spring Modulith.
- [docs/MCP.md](docs/MCP.md) — Servidores MCP recomendados e instrucciones de configuración.
