# Semestr Web (`web/`)

Cliente web de **Semestr** construido con **React 19.3**, **TypeScript 6**, **Vite 8 (Rolldown)** y **Tailwind CSS v4**.

## Requisitos

- **Node.js `>= 22.12.0`** (objetivo **Node 24 LTS / 26 LTS**).
- Backend de Semestr corriendo en `http://localhost:8080` (opcional para pruebas unitarias o desarrollo de UI).

## Comandos principales

```bash
cd web

# Instalar dependencias
npm install

# Desarrollo local (http://localhost:5173)
npm run dev

# Verificación completa (mismos pasos que .github/workflows/web-ci.yml)
npm run lint
npm run typecheck
npm run test
npm run build

# Regenerar tipos TypeScript desde OpenAPI del backend (cuando el backend está arriba)
npm run api:generate
```

## Estructura base

- `src/styles/tokens.css` — Tokens `@theme` de Tailwind v4 alineados con [docs/design/design-system.md](../docs/design/design-system.md).
- `src/i18n/` — Textos externalizados en español (`RNF-18`), listos para adaptación por `education_level`.
- `src/lib/date/utc.ts` — Conversión UTC → zona horaria del usuario (`RNF-15`) y cálculo dinámico de `ATRASADA` (`RN-04`).
- `src/lib/api/` — Cliente `openapi-fetch` tipado con `schema.d.ts` y soporte de token Bearer.
- `src/features/agenda/` — Capa encapsulada de filtros (`useAgendaFilters`) con hooks para R2–R6 (`periodId`, `programId`, `projectId`, `context`).
- `src/app/` & `src/pages/` — `AppShell` responsivo (sidebar desktop + barra inferior móvil) y vistas base (`Hoy`, `Agenda`, `Calendario`, `Cursos`).
