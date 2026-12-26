# Guía de Validación de Etapa 2 — Beta Web Temprana y 1 Semana de Uso Diario (`SMTR-40` / `SMTR-119`)

**Objetivo (§11.1 de [docs/Requirements.md](../Requirements.md)):** Validar en uso diario real durante **7 días consecutivos** todas las capacidades de la Etapa 2 (Landing pública, Calendario interactivo, Vista Hoy, Enlace ICS externo en vivo, Caché de lectura sin conexión y observabilidad Sentry + Umami), documentar fricciones y priorizar ajustes antes de iniciar la **Etapa 3 (Flutter)**.

---

## 1. Entorno de pruebas (Staging)

| Recurso | URL |
|---|---|
| **Web Staging (Vercel · rama `develop`)** | `https://semestr-git-develop-shiar-owo-s-projects.vercel.app` |
| **API Backend Staging (Render · rama `develop`)** | `https://semestr-anmb.onrender.com` |
| **Swagger UI / OpenAPI** | `https://semestr-anmb.onrender.com/swagger-ui/index.html` |
| **Health check** | `https://semestr-anmb.onrender.com/actuator/health` |

### Pre-chequeo técnico antes de iniciar la semana

1. Confirmar variables de observabilidad en Render y Vercel según [staging-setup.md](../deploy/staging-setup.md) §6 (`SENTRY_DSN`, `VITE_SENTRY_DSN`, `VITE_UMAMI_SCRIPT_URL`, `VITE_UMAMI_WEBSITE_ID`, `VITE_UMAMI_DOMAINS`).
2. Ejecutar el smoke E2E automatizado de Etapa 2:
   ```bash
   ./scripts/verify-etapa2-staging.sh \
     "https://semestr-anmb.onrender.com" \
     "https://semestr-git-develop-shiar-owo-s-projects.vercel.app"
   ```
3. Confirmar que el monitor externo de `/actuator/health` está activo y en verde.

---

## 2. Lista de verificación funcional en vivo (Día 0)

Marcar cada punto una vez probado en staging real (desktop y móvil):

| # | Área / Requerimiento | Verificación manual | Estado | Notas / Clave Jira |
|---|---|---|---|---|
| **V1** | **Landing pública (`VIS-12`, `CA-15`)** | En ventana de incógnito abrir `/` → se muestra la landing (sin salto a `/login`), pestañas de vista previa funcionan, tema claro/oscuro legible en móvil `390px` y desktop. Enlaces a `/login` y `/register` y retorno "Volver al inicio". | [ ] | |
| **V2** | **Vista Hoy (`VIS-08`, `VIS-09`, `CA-09`)** | Con sesión activa abrir `/` → entra directo a **Hoy**, muestra los 4 contadores, separa atrasadas arriba, permite capturar con barra rápida/atajo `N`, completar y deshacer ("Reabrir"). | [ ] | |
| **V3** | **Calendario interactivo (`VIS-02..04`, `CA-05`)** | Alternar Mes / Semana / Día, navegar entre meses, confirmar colores por curso y abrir/editar/completar desde el panel lateral. Probar en **Chrome/Chromium**, **Firefox** y **Safari/WebKit** (si aplica). | [ ] | |
| **V4** | **Enlace ICS en vivo (`VIS-10`, `RN-12`, `CA-13`, `SMTR-114`)** | Generar enlace desde `/profile#ics`, copiarlo y suscribirlo en **Google Calendar** y **Outlook** (y Apple Calendar si está disponible). Confirmar que aparecen actividades pendientes (incluyendo todo el día y rango horario) y no las completadas. Regenerar enlace → confirmar que el anterior responde `404` y deja de actualizarse. Revocar → `404`. | [ ] | |
| **V5** | **Caché de lectura sin conexión (`VIS-11`, `RN-13`, `CA-14`)** | Abrir `/agenda`, `/`, `/calendar` online. En DevTools → *Network* → **Offline** (y recargar la pestaña): confirmar banner **"Sin conexión (solo lectura)"** con fecha/hora de última actualización, contenido legible en caché y botones de escritura + atajo `N` deshabilitados. Al volver a **Online**, el banner desaparece y los datos se actualizan. | [ ] | |
| **V6** | **Observabilidad Sentry (`SMTR-118`, `RNF-21`)** | Provocar un error controlado de prueba en entorno staging (sin datos reales) o revisar captura de `ErrorBoundary` / excepción 5xx en backend; verificar en Sentry que **no aparece** `email`, `Authorization`, `Cookie` ni el token ICS sin enmascarar (`[REDACTED]`). | [ ] | |
| **V7** | **Analítica privada Umami (`SMTR-118`)** | Navegar por `/` → `/login` → `/courses` → `/calendar` → completar actividad → generar ICS. Confirmar en el panel de Umami que llegan `pageviews` y eventos (`course_created`, `activity_created`, `activity_completed`, `calendar_view_changed`, `ics_link_generated`, `offline_mode_entered`) sin cookies ni PII. Confirmar que con `Do Not Track` activo no se inyecta el script. | [ ] | |

---

## 3. Registro de 1 semana de uso diario real (`SMTR-119`)

Usar Semestr Web con cursos y entregas reales (propios y opcionalmente 2–3 compañeros de beta temprana) durante 7 días:

| Día | Fecha | Vistas usadas | Tareas creadas / completadas | Dispositivo / Navegador | Fricciones o errores observados | Gravedad (`Alta`/`Media`/`Baja`) |
|---|---|---|---|---|---|---|
| **Día 1** | | | | | | |
| **Día 2** | | | | | | |
| **Día 3** | | | | | | |
| **Día 4** | | | | | | |
| **Día 5** | | | | | | |
| **Día 6** | | | | | | |
| **Día 7** | | | | | | |

---

## 4. Lista priorizada de ajustes pre-Flutter (Etapa 3)

| Prioridad | Tipo (`Bug` / `Mejora`) | Descripción breve | Impacto | Clave Jira | Estado |
|---|---|---|---|---|---|
| P0 (Bloqueante) | | | | | |
| P1 (Alta) | | | | | |
| P2 (Media / Backlog) | | | | | |

---

## 5. Criterio de salida de Etapa 2 y registro en Jira

- **Condición de salida (§11.1):**
  - Verificaciones `V1`–`V7` completadas en verde (incluyendo suscripción real ICS en Google Calendar/Outlook).
  - **7 días de uso diario real** documentados sin fricciones graves ni bugs P0 abiertos.
  - Lista de mejoras priorizadas cargada en Jira antes de arrancar la **Etapa 3 (Flutter)**.
- **Cómo registrar hallazgos en Jira (`SMTR`):**
  - Tipo: `Bug` o `Task`.
  - Labels: `release:R1`, `etapa-2`, `layer:web` / `layer:backend` / `layer:devops`, `moscow:must` si bloquea Etapa 3.
  - Referenciar el Epic correspondiente (`SMTR-5` para vistas/ICS/offline/landing, `SMTR-8` para observabilidad/QA).
