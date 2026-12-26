# Guía de Validación de Etapa 1 — Staging Web (`SMTR-35` / `SMTR-103` / `SMTR-104`)

**Objetivo (§11.1 de [docs/Requirements.md](../Requirements.md)):** Verificar que al menos **5 estudiantes reales** de educación superior/posgrado logran registrarse, configurar su perfil, crear cursos, crear y completar actividades (incluyendo captura rápida y control de atrasadas) en Web **sin ayuda guiada**.

---

## 1. Entorno de pruebas (Staging)

| Recurso | URL |
|---|---|
| **Web Staging (Vercel · rama `develop`)** | `https://semestr-git-develop-shiar-owo-s-projects.vercel.app` |
| **API Backend Staging (Render · rama `develop`)** | `https://semestr-anmb.onrender.com` |
| **Swagger UI / OpenAPI** | `https://semestr-anmb.onrender.com/swagger-ui/index.html` |
| **Health check** | `https://semestr-anmb.onrender.com/actuator/health` |

### Pre-chequeo técnico antes de cada sesión (5 minutos antes)

1. Despertar Render (cold start del plan gratuito) y comprobar que `V5__create_activities.sql`, CORS y el flujo punta a punta de Etapa 1 responden correctamente:
   ```bash
   ./scripts/verify-etapa1-staging.sh \
     "https://semestr-anmb.onrender.com" \
     "https://semestr-git-develop-shiar-owo-s-projects.vercel.app"
   ```
2. Confirmar que el navegador del participante esté en una ventana limpia (incógnito o sin sesión previa en `localStorage`).
3. Probar idealmente **3 participantes en Desktop** y **2 participantes en móvil (o viewport 390×844)**.

---

## 2. Reglas de facilitación

- **Sin ayuda guiada:** No indicar en qué botón hacer clic; solo leer la consigna y observar.
- **Pensar en voz alta:** Pedir al estudiante que comente qué espera que ocurra antes de interactuar.
- **Intervención mínima:** Solo destrabar si queda bloqueado más de 90 segundos (anotar el bloqueo como hallazgo de usabilidad).
- **Datos de prueba:** Cada estudiante puede usar un correo de prueba único (p. ej. `test.e1@semestr-qa.edu.pe` y una contraseña de >= 8 caracteres); los datos quedan aislados por cuenta (`RN-01`, `RNF-04`).

---

## 3. Guion de tareas (15–20 minutos por participante)

| # | Requerimientos | Consigna literal para el estudiante | Criterio de éxito observable |
|---|---|---|---|
| **T1 · Registro y perfil** | `AUT-01`, `CA-12`, `AUT-04` | *"Crea tu cuenta en Semestr, inicia sesión y verifica en Perfil que tu zona horaria (`America/Lima`) y nivel educativo sean los correctos."* | Completa registro aceptando términos y confirmación >=18 años, inicia sesión y guarda ajuste en `/profile` sin ayuda. |
| **T2 · Crear 2 cursos** | `CUR-01..03` | *"Crea 2 cursos que estés llevando (por ejemplo, `Cálculo II` y `Programación Web`), cada uno con un color distinto."* | Crea ambos cursos desde `/courses` con colores diferenciados y los ve listados. |
| **T3 · Crear 3 actividades** | `ACT-01..03`, `ACT-09`, `ACT-10` | *"Registra 3 actividades: (1) una tarea rápida solo con título y fecha usando la captura rápida; (2) un examen de 10:00 a 12:00 asociado a uno de tus cursos con prioridad Alta; (3) una entrega con fecha de ayer para simular un pendiente vencido."* | Crea las 3 actividades: usa barra rápida o atajo `N`/`+ Nueva actividad` para la 1ª, `Más opciones` + hora de fin para la 2ª y fecha pasada para la 3ª. |
| **T4 · Verificar atrasada y filtrar Agenda** | `VIS-01`, `VIS-05`, `VIS-06`, `CA-03` | *"Ve a la Agenda, identifica qué actividad figura atrasada, luego filtra por uno de tus cursos o busca una palabra en el buscador y vuelve a limpiar los filtros."* | Ubica la sección **Atrasadas** y el badge rojo, aplica al menos 1 filtro + búsqueda `q`, y limpia los filtros. |
| **T5 · Completar, revisar historial y reabrir** | `ACT-05..07`, `CA-02`, `RN-07` | *"Marca una de tus actividades como completada, entra a Actividades completadas para verla ahí y luego reabre la actividad atrasada si la completaste (o completa y reabre la atrasada) verificando si sigue apareciendo como atrasada."* | Completa 1 actividad, confirma aparición en `/completed` con fecha de completado, y al reabrir una vencida observa que conserva su fecha y vuelve a **Atrasadas**. |
| **T6 · Detalle, edición y eliminación** | `VIS-07`, `ACT-04` | *"Abre el detalle de una actividad, cámbiale el título o agrégale una descripción y luego elimina una actividad de prueba."* | Navega a `/activities/:id`, edita y guarda correctamente, y elimina tras confirmar. |

---

## 4. Preguntas breves de cierre (3 minutos)

1. ¿Qué tarea te resultó más rápida y cuál te generó dudas?
2. ¿Entendiste la diferencia entre **Captura rápida** (`+ Nueva actividad` / barra en Hoy / tecla `N`) y **Más opciones**?
3. ¿Te resultó claro cuándo una actividad es **Todo el día**, cuándo tiene **hora de fin** y por qué aparece como **Atrasada**?
4. ¿Algo en los textos, colores o navegación móvil te pareció confuso?

---

## 5. Registro de resultados (`SMTR-104`)

| Participante | Nivel educativo | Dispositivo | T1 | T2 | T3 | T4 | T5 | T6 | Tiempo total | Hallazgos / Fricciones / Clave Jira |
|---|---|---|---|---|---|---|---|---|---|---|
| **E1** | | Desktop / Móvil | | | | | | | | |
| **E2** | | Desktop / Móvil | | | | | | | | |
| **E3** | | Desktop / Móvil | | | | | | | | |
| **E4** | | Desktop / Móvil | | | | | | | | |
| **E5** | | Desktop / Móvil | | | | | | | | |

> Leyenda recomendada: `OK` (completada sin ayuda) · `OK-F` (completada con fricción menor) · `BLQ` (requirió ayuda / bug bloqueante).

---

## 6. Criterio de salida de Etapa 1 y registro en Jira

- **Condición de salida (§11.1):** >= 5 estudiantes completan el flujo núcleo (`T1`–`T5`) sin ayuda guiada y **0 bugs críticos abiertos**.
- **Cómo registrar hallazgos en Jira (`SMTR`):**
  - Tipo: `Bug` (errores funcionales/visuales) o `Task` (mejoras de usabilidad).
  - Labels obligatorios: `release:R1`, `etapa-1`, `layer:web` o `layer:backend`, `moscow:must` (si es bloqueante para Etapa 2).
  - Vincular al sprint actual o al Epic correspondiente (`SMTR-2`, `SMTR-3`, `SMTR-4`, `SMTR-5`).
