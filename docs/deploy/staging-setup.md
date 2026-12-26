# Guía de Staging — Neon + Render + Vercel (`SMTR-24`)

Pasos para aprovisionar el entorno de staging gratuito conectado a la rama `develop` y activar el despliegue automático desde GitHub Actions.

---

## 1. Base de datos PostgreSQL 18 en Neon

1. Crea un proyecto en **Neon** seleccionando **PostgreSQL 18** y la región más cercana (por ejemplo, `us-east-1`).
2. Crea la base de datos `semestr_staging` (o usa la base por defecto `neondb`).
3. Copia los datos de conexión directa (sin `-pooler` para que Flyway opere sin bloqueos de *prepared statements*):
   - `SPRING_DATASOURCE_URL`: `jdbc:postgresql://<host>.neon.tech/<db>?sslmode=require&channelBinding=require`
   - `SPRING_DATASOURCE_USERNAME`: `<usuario_neon>`
   - `SPRING_DATASOURCE_PASSWORD`: `<password_neon>`

---

## 2. Frontend Web en Vercel (`web/`)

1. En **Vercel**, importa el repositorio `Shiar-owo/Semestr`.
2. Configura:
   - **Root Directory:** `web`
   - **Framework Preset:** `Vite`
   - **Production / Staging Branch:** `develop`
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
3. Anota la URL pública HTTPS asignada por Vercel (por ejemplo `https://semestr-staging.vercel.app`).
4. (Tras crear Render en el paso 3) añade la variable de entorno en Vercel:
   - `VITE_API_BASE_URL` = `https://<tu-servicio-render>.onrender.com/api/v1`

---

## 3. Backend Docker en Render (`backend/`)

1. En **Render**, crea un **Blueprint** apuntando a [render.yaml](../../render.yaml) (o un *Web Service* con **Runtime: Docker**, **Root Directory:** `backend`, **Branch:** `develop`, **Health Check Path:** `/actuator/health`).
2. Configura las variables secretas (`sync: false`):
   - `SPRING_DATASOURCE_URL`
   - `SPRING_DATASOURCE_USERNAME`
   - `SPRING_DATASOURCE_PASSWORD`
   - `CORS_ALLOWED_ORIGINS` = `https://<tu-dominio-vercel>.vercel.app` (sin barra final; `RNF-06`)
3. En **Settings → Deploy Hook** del servicio en Render, copia el **Deploy Hook URL**.

---

## 4. Activar secretos y variables en GitHub Actions (`gh`)

Ejecuta desde la raíz del repositorio:

```bash
gh secret set RENDER_STAGING_DEPLOY_HOOK_URL --body "https://api.render.com/deploy/srv-..."
gh variable set STAGING_BACKEND_URL --body "https://<tu-servicio-render>.onrender.com"
gh variable set STAGING_WEB_URL --body "https://<tu-dominio-vercel>.vercel.app"
gh variable set DEPLOY_ENABLED --body "true"
```

---

## 5. Verificación (`SMTR-68`)

Con los servicios desplegados, ejecuta:

```bash
./scripts/verify-staging.sh "https://<tu-servicio-render>.onrender.com" "https://<tu-dominio-vercel>.vercel.app"
```

El script valida HTTPS (`RNF-02`), `/actuator/health` (`UP`), `/v3/api-docs`, `/swagger-ui/index.html`, CORS restringido (`RNF-06`) y el rewrite SPA de Vercel (`/agenda`).

---

## 6. Observabilidad: Sentry, Umami y Healthcheck (`SMTR-40` / `SMTR-118`)

Tanto **Sentry** (registro de errores sin PII) como **Umami** (analítica privada sin cookies) son *opt-in* por variables de entorno: si no se configuran, la app opera con normalidad sin enviar eventos.

### Backend en Render (`backend/`)

Configura en **Render → Environment**:

| Variable | Valor recomendado en staging | Notas |
|---|---|---|
| `SENTRY_DSN` | `https://<key>@o<org>.ingest.sentry.io/<project>` | Secreto del proyecto Spring Boot en Sentry. Si queda vacío, Sentry permanece deshabilitado. |
| `SENTRY_ENVIRONMENT` | `staging` | Ya definido en [render.yaml](../../render.yaml). |
| `SENTRY_RELEASE` | *(opcional)* SHA o tag | Permite correlacionar regresiones con despliegues. |
| `SENTRY_TRACES_SAMPLE_RATE` | `0.1` | Muestreo bajo para respetar cuota gratuita. |

> **Privacidad (`RNF-21`):** `SentryPrivacyBeforeSendCallback` descarta excepciones 4xx esperadas, elimina `user`/PII, encabezados `Authorization`/`Cookie`/`X-Api-Key`, cuerpo y query string, y enmascara los tokens ICS (`/api/v1/calendar/[REDACTED].ics`) en URLs, transacciones y breadcrumbs.

### Frontend Web en Vercel (`web/`)

Configura en **Vercel → Settings → Environment Variables** (entorno *Preview* / rama `develop`):

| Variable | Valor recomendado en staging | Notas |
|---|---|---|
| `VITE_APP_ENV` | `staging` | Etiqueta de entorno enviada a Sentry. |
| `VITE_APP_RELEASE` | *(opcional)* SHA o tag | Correlación de errores con despliegue web. |
| `VITE_SENTRY_DSN` | `https://<key>@o<org>.ingest.sentry.io/<project>` | DSN público del proyecto React en Sentry. |
| `VITE_SENTRY_TRACES_SAMPLE_RATE` | `0.1` | Muestreo de rendimiento opcional (`0`–`1`). |
| `VITE_UMAMI_SCRIPT_URL` | `https://cloud.umami.is/script.js` | URL del script de tu instancia Umami Cloud o self-hosted. |
| `VITE_UMAMI_WEBSITE_ID` | `<uuid-sitio-umami>` | ID del sitio creado en Umami. |
| `VITE_UMAMI_DOMAINS` | `semestr-git-develop-shiar-owo-s-projects.vercel.app` | *(Opcional)* Restringe la recolección a este dominio. |

> Tras añadir o cambiar variables `VITE_*` en Vercel, ejecuta un **Redeploy** para que queden incorporadas en el bundle de Vite. Umami respeta `Do Not Track` (`navigator.doNotTrack === '1'`).

### Monitoreo de disponibilidad (Healthcheck externo)

Configura un monitor gratuito (por ejemplo, **UptimeRobot** o **Better Stack**) haciendo `GET` cada 5–10 minutos a:

- `https://<tu-servicio-render>.onrender.com/actuator/health` (esperado HTTP `200` con `"status":"UP"`).

### Smoke E2E de Etapa 2

```bash
./scripts/verify-etapa2-staging.sh \
  "https://<tu-servicio-render>.onrender.com" \
  "https://<tu-dominio-vercel>.vercel.app"
```
