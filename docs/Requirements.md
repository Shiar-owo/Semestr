# Requerimientos: App de Agenda Académica para Educación Superior

**Nombre del producto:** Semestr
**Stack:** Spring Boot 4.2 (Java 21 · Spring Modulith) · React 19.3 (Vite 8 · TS 6 · Node 26 LTS) · Flutter 3.50 (Dart 3.14) · PostgreSQL 18
**Versión del documento:** 3.4 (se agrega épica de evolución futura §7.13 Grupos de estudio y colaboración grupal `GRP` en R6; decisiones de sección 10 cerradas: edad mínima 18, web primero, gratuito, recordatorios web en R1, período de gracia, push adelantado a R2, IA diferida a evolución, stack Neon/Render/Vercel/Cloudinary)

## Contenido
1. Visión y alcance
2. Glosario
3. Roadmap por releases
4. MVP (R1): requerimientos funcionales
5. Requerimientos no funcionales
6. Arquitectura y datos del MVP
7. Evolución (R2 a R6): una épica por tema
8. Decisiones del MVP que preparan la evolución
9. Riesgos
10. Preguntas abiertas y decisiones tomadas
11. Plan de trabajo

---

## 1. Visión y alcance

### 1.1 Propósito
Aplicación para que estudiantes de educación superior organicen sus actividades académicas (tareas, exámenes, proyectos, etc.) mediante una agenda con vista de lista y de calendario. A futuro crece hacia el horario de clases, los períodos académicos, la importación inteligente del sílabo, las notas con cálculo de lo necesario para aprobar, las subtareas, los proyectos, los archivos y los grupos de estudio y proyectos grupales.

### 1.2 Público objetivo
Estudiantes de educación superior y posgrado.

| Nivel (`education_level`) | Ejemplos |
|---|---|
| `UNIVERSIDAD` | Pregrado universitario |
| `INSTITUTO` | Institutos y educación superior técnica |
| `MAESTRIA` | Maestrías y especializaciones |
| `DOCTORADO` | Programas doctorales |
| `OTRO` | Diplomados, certificaciones y otros estudios posteriores al colegio |

Cada usuario ve y gestiona únicamente sus propios datos.

### 1.3 Alcance del MVP (R1)
Un único backend (API REST) consumido por dos clientes: **web** (React) y **móvil** (Flutter, Android e iOS).

El MVP maneja **un único contexto académico por usuario**: sus cursos y sus actividades. Incluye:
- Registro e inicio de sesión
- CRUD de cursos
- CRUD de actividades (tareas, exámenes, proyectos, etc.)
- Marcar actividad como completada o reabrirla
- Vistas de lista (incluida "Hoy") y de calendario (mes, semana, día)
- Filtros por curso, tipo, estado y prioridad
- Recordatorios básicos en web y móvil
- Enlace ICS para ver las actividades en Google Calendar y otros calendarios
- Caché de lectura para abrir rápido y consultar sin conexión
- Eliminar cuenta y exportar datos

### 1.4 Fuera del alcance permanente
| Fuera del alcance | Motivo |
|---|---|
| Colegio y educación básica | El producto es para educación superior |
| Usuarios menores de edad | Exige consentimiento de tutores y normativa específica de protección de datos. Se define una edad mínima de **18 años** en los términos de uso (confirmada para el registro y publicación en tiendas) |
| Roles de docente, padre/madre o tutor | Es otro producto, con usuarios y permisos distintos |
| Cuentas institucionales y administración de una universidad | Es otro producto |
| Importación desde sistemas académicos de la institución | Depende de integraciones por institución |
| Escalas cualitativas por letras (AD, A, B, C) | Propias del sistema escolar |

Lo que queda para más adelante pero sin fecha está en el backlog (sección 3.2).

### 1.5 Convenciones de este documento
- **Identificadores por módulo:** `AUT`, `PRV`, `CUR`, `ACT`, `VIS`, `REC` (MVP); `HOR` (horario), `PER` (períodos), `IMP` (importación), `NOT` (notas), `ENL` (enlaces), `SUB` (subtareas), `PRY` (proyectos), `PRG` (programas), `NIV` (niveles), `PSH` (push), `OFF` (offline), `ADJ` (adjuntos), `GRP` (grupos de estudio). Cada requerimiento tiene un código estable (por ejemplo `ACT-03`) que no cambia al agregar otros.
- **Prioridad MoSCoW:** **M** = Must (indispensable para el release), **S** = Should (importante, puede aplazarse si es necesario), **C** = Could (deseable).
- **Reglas de negocio** (`RN-xx` en el MVP) y **criterios de aceptación** (`CA-xx`) usan el formato Dado / Cuando / Entonces.
- Este documento dice **qué** debe hacer el sistema. Las rutas de la API se resumen en tablas, y la **fuente de verdad de la API será el OpenAPI** generado por el backend.

---

## 2. Glosario

| Término | Significado |
|---|---|
| Actividad | Tarea, examen, proyecto (entrega puntual), exposición u otro pendiente académico |
| Curso | Asignatura, materia o módulo a la que pertenece una actividad |
| Atrasada | Actividad pendiente cuya fecha de entrega ya pasó (estado calculado, no almacenado) |
| Período académico | Tramo en que se dictan los cursos: semestre, ciclo, trimestre, módulo, año u otro. Nombre técnico: `academic_periods` (R2) |
| Programa académico | Estudio que cursa el usuario: carrera, instituto, maestría, doctorado u otro. Nombre técnico: `programs` (R4) |
| Nivel educativo | Categoría del estudio del usuario (`UNIVERSIDAD`, `INSTITUTO`, `MAESTRIA`, `DOCTORADO`, `OTRO`) |
| Proyecto (R4) | Contenedor de tareas e hitos, a diferencia de la actividad de tipo `PROYECTO`, que es una entrega puntual |
| Fase (R3) | Agrupación opcional de componentes de evaluación de un curso (fase, unidad, bimestre); nombre editable |
| Componente de evaluación (R3) | Parte de la nota de un curso con nombre, tipo y peso (examen, práctica, laboratorio, etc.) |
| Sesión de clase (R2) | Ocurrencia semanal de una clase de un curso en el horario; no es una actividad |
| Enlace ICS | URL privada de solo lectura que permite suscribir el calendario de la aplicación desde otros calendarios |
| Grupo de estudio (R6) | Espacio colaborativo que agrupa a varios estudiantes para compartir entregas grupales ("para todos") y coordinar proyectos en equipo con tareas asignables por integrante |

---

## 3. Roadmap por releases

### 3.1 Releases
| Release | Contenido | Sección | Condición para empezarlo |
|---|---|---|---|
| **R1: MVP** | Cuenta, cursos, actividades, agenda y calendario, recordatorios locales (móvil) y avisos en web, enlace ICS, caché de lectura, eliminar cuenta (con período de gracia) y exportar datos | 4 | Etapa 0 de fundamentos cumplida (11.1) |
| **R2: Horario, períodos, importación CSV/ICS y push** | Horario de clases recurrente, períodos académicos, importar CSV/ICS y notificaciones push remotas | 7.1, 7.2, 7.3, 7.10 | R1 cumple las metas de activación y retención (11.2) |
| **R3: Notas y enlaces** | Notas con componentes y fases, "qué necesito para aprobar", promedio ponderado; enlaces en actividades | 7.4, 7.5 | Los usuarios usan períodos y piden notas |
| **R4: Subtareas, proyectos y programas** | Subtareas, proyectos académicos, múltiples programas académicos | 7.6, 7.7, 7.8 | Demanda confirmada con usuarios |
| **R5: Offline y adaptación** | Modo offline completo y adaptación por nivel educativo | 7.9, 7.11 | Retención medida y uso consolidado |
| **R6: Según demanda y evolución futura** | Archivos adjuntos, proyectos personales y laborales, hitos, tablero Kanban, importación de sílabo y captura con IA, grupos de estudio y proyectos grupales | 7.12, 7.7, 7.3, 7.13 | Demanda validada con usuarios (y prioridad futura para IA) |

> El orden es una hipótesis. Cada release arranca solo si el anterior cumple su condición de entrada, y debe ajustarse con lo que pidan los primeros usuarios (ver sección 10).

### 3.2 Backlog sin priorizar
- Actividades recurrentes generales (no ligadas al horario)
- Integración bidireccional con Google Calendar
- Inicio de sesión con Google
- Estadísticas y resumen comparativo por período
- Vista previa automática de enlaces
- Adjuntos directamente en cursos, notas y proyectos

---

## 4. MVP (R1): requerimientos funcionales

### 4.1 Autenticación y cuenta (`AUT`)
| ID | Requerimiento | Prioridad |
|---|---|---|
| AUT-01 | El usuario puede registrarse con nombre, correo y contraseña | M |
| AUT-02 | El usuario puede iniciar sesión con correo y contraseña | M |
| AUT-03 | El sistema mantiene la sesión mediante access token y refresh token | M |
| AUT-04 | El usuario puede cerrar sesión (invalida el refresh token) | M |
| AUT-05 | El usuario puede configurar su zona horaria y, opcionalmente, su nivel educativo | S |
| AUT-06 | El usuario puede cambiar su contraseña | S |
| AUT-07 | Recuperación de contraseña por correo (requiere un servicio de envío de correo) | C |
| AUT-08 | Al registrarse, el usuario acepta los términos de uso y la política de privacidad y confirma tener al menos **18 años** (ver sección 1.4) | M |

### 4.2 Privacidad de datos (`PRV`)
| ID | Requerimiento | Prioridad |
|---|---|---|
| PRV-01 | El usuario puede solicitar eliminar su cuenta y todos sus datos con confirmación de contraseña y un **período de gracia configurable** (30 días por defecto, cancelable antes de su vencimiento) previo al borrado definitivo | S |
| PRV-02 | El usuario puede exportar todos sus datos en un archivo (JSON) | S |

### 4.3 Gestión de cursos (`CUR`)
| ID | Requerimiento | Prioridad |
|---|---|---|
| CUR-01 | Crear un curso con nombre, código, profesor, período (campo de texto informativo, ej. `2026-II`, `Ciclo III`, `Módulo 2`) y color | M |
| CUR-02 | Listar, editar y eliminar cursos propios | M |
| CUR-03 | Archivar un curso (se oculta de selectores y de la agenda, pero conserva sus actividades). Permite "cerrar" los cursos de un ciclo terminado sin perder su registro | S |
| CUR-04 | Al eliminar un curso, el sistema pide decidir qué hacer con sus actividades (eliminarlas o dejarlas sin curso) | S |

### 4.4 Gestión de actividades (`ACT`)
| ID | Requerimiento | Prioridad |
|---|---|---|
| ACT-01 | Crear una actividad con: título (obligatorio), descripción, curso, tipo, fecha de entrega (obligatoria), hora de entrega (sugerida por defecto; opcional si se marca como todo el día) y prioridad | M |
| ACT-02 | Tipos de actividad: `TAREA`, `EXAMEN`, `PROYECTO`, `EXPOSICION`, `OTRO` | M |
| ACT-03 | Prioridades: `BAJA`, `MEDIA`, `ALTA` | S |
| ACT-04 | Editar y eliminar actividades propias | M |
| ACT-05 | Una actividad permanece activa hasta ser marcada como completada | M |
| ACT-06 | Marcar una actividad como completada (registra `completed_at`) | M |
| ACT-07 | Reabrir una actividad completada | M |
| ACT-08 | Las actividades pendientes con fecha vencida se muestran como **atrasadas**; nunca se ocultan ni se eliminan automáticamente | M |
| ACT-09 | Indicar que una actividad es de **todo el día** (`all_day = true`, cuando no aplique hora) y, opcionalmente, una **hora de fin** (por ejemplo, un examen de 10:00 a 12:00); por defecto la hora viene sugerida (`all_day = false`) | S |
| ACT-10 | **Captura rápida:** crear una actividad indicando solo título y fecha; el resto toma valores por defecto | S |

### 4.5 Visualización (`VIS`)
| ID | Requerimiento | Prioridad |
|---|---|---|
| VIS-01 | Vista de lista agrupada por: atrasadas, hoy, próximas y completadas | M |
| VIS-02 | Vista de calendario con modos mes, semana y día | M |
| VIS-03 | En el calendario, cada actividad se identifica con el color de su curso | S |
| VIS-04 | Al seleccionar un día o actividad en el calendario se muestra el detalle | M |
| VIS-05 | Filtros por curso, tipo, estado y prioridad | M |
| VIS-06 | Búsqueda por texto en título y descripción | S |
| VIS-07 | Pantalla de detalle de actividad | M |
| VIS-08 | Indicador de resumen (pendientes, atrasadas, completadas esta semana) | C |
| VIS-09 | **Vista "Hoy":** actividades de hoy y atrasadas, como pantalla de inicio | S |
| VIS-10 | **Enlace ICS:** obtener un enlace privado de suscripción para ver las actividades pendientes en Google Calendar, Outlook u otros calendarios (solo lectura) | S |
| VIS-11 | **Caché de lectura:** la aplicación guarda la última agenda consultada para abrir rápido y mostrarla sin conexión, en solo lectura y con la hora de la última actualización | S |
| VIS-12 | **Página inicial pública (Landing web):** página informativa y atractiva en la raíz web (`/`) para visitantes sin sesión, presentando la propuesta de valor, vistas clave de Semestr y accesos directos a inicio de sesión (`/login`) y registro (`/register`); los usuarios con sesión activa acceden directamente a la vista **Hoy** (`VIS-09`) | S |

### 4.6 Recordatorios (`REC`)
| ID | Requerimiento | Prioridad |
|---|---|---|
| REC-01 | En el móvil, recibir un recordatorio local antes de la fecha de entrega de una actividad pendiente. Se usan notificaciones locales de Flutter, sin servidor de push | S |
| REC-02 | Configurar la anticipación del recordatorio por actividad (por ejemplo, 1 día antes o 1 hora antes) y un valor por defecto del usuario | S |
| REC-03 | Aviso diario con el resumen de actividades de hoy y atrasadas, a una hora configurable | C |
| REC-04 | En la web, recibir avisos/recordatorios de actividades pendientes mientras la pestaña está abierta (notificaciones del navegador o aviso en pantalla, respetando `REC-02`) | S |

### 4.7 Reglas de negocio
| ID | Regla |
|---|---|
| RN-01 | Toda actividad pertenece a un único usuario |
| RN-02 | El curso de una actividad es opcional, pero si se asigna debe pertenecer al mismo usuario |
| RN-03 | `status` solo puede ser `PENDIENTE` o `COMPLETADA` (en R6 se podrá agregar `EN_PROGRESO`, ver 7.7) |
| RN-04 | Una actividad es **atrasada** si `status = PENDIENTE` y su fecha límite ya pasó. La fecha límite es `end_date` si existe, o `due_date` en caso contrario. En actividades de todo el día, vence al terminar ese día en la zona horaria del usuario. Este estado se calcula, no se almacena |
| RN-05 | Al completar una actividad se guarda `completed_at`; al reabrirla vuelve a `null` |
| RN-06 | El correo del usuario es único |
| RN-07 | Una actividad completada no cambia su fecha de entrega al reabrirse; si ya venció, aparece como atrasada |
| RN-08 | Si existe `end_date`, debe ser igual o posterior a `due_date` |
| RN-09 | Los recordatorios solo aplican a actividades pendientes; se cancelan al completar o eliminar la actividad y se reprograman al cambiar su fecha. En el MVP, el móvil programa avisos locales al abrir y sincronizar la aplicación, y la web emite avisos mientras la pestaña está abierta (notificaciones del navegador / aviso en pantalla); el push remoto en segundo plano llega con `PSH` en R2. En actividades de todo el día, la anticipación se calcula respecto a una hora fija (por defecto las 08:00 en la zona horaria del usuario) |
| RN-10 | Archivar un curso no elimina ni modifica sus actividades |
| RN-11 | Al solicitar eliminar la cuenta (previa confirmación con contraseña), se revocan de inmediato las sesiones (`refresh_tokens`) y el enlace ICS (`calendar_token_hash`) y la cuenta entra en un **período de gracia configurable** (30 días por defecto). Durante ese plazo el usuario puede cancelar la eliminación y reactivar su cuenta (`POST /users/me/cancel-deletion`); al vencer el plazo, un proceso programado ejecuta el borrado físico definitivo de todos sus datos |
| RN-12 | El enlace ICS contiene un token secreto de solo lectura (mínimo 128 bits, guardado como hash), no requiere sesión, se puede regenerar o revocar, e incluye solo actividades no eliminadas del usuario (pendientes y atrasadas) |
| RN-13 | La caché de lectura es solo de consulta: sin conexión no se pueden crear ni modificar actividades, y la pantalla indica la hora de la última actualización |

### 4.8 Criterios de aceptación
**CA-01: Crear actividad**
- Dado un usuario autenticado, cuando completa título y fecha de entrega y guarda, entonces la actividad aparece en la lista y en el calendario en la fecha indicada.

**CA-02: Completar actividad**
- Dado una actividad pendiente, cuando el usuario la marca como completada, entonces sale de "pendientes", aparece en "completadas" y tiene `completed_at`.

**CA-03: Actividad atrasada**
- Dado una actividad pendiente con fecha pasada, cuando el usuario abre la agenda, entonces se muestra en la sección "atrasadas" y permanece ahí hasta completarla.

**CA-04: Aislamiento de datos**
- Dado dos usuarios distintos, cuando uno intenta acceder a una actividad del otro por ID, entonces la API responde `404` o `403`.

**CA-05: Calendario por rango**
- Cuando el usuario navega a otro mes, el cliente consulta `GET /activities?from=&to=` y muestra solo las actividades de ese rango.

**CA-06: Archivar curso**
- Cuando el usuario archiva un curso, este deja de aparecer en selectores y en la agenda, pero sus actividades se conservan y el curso puede restaurarse.

**CA-07: Recordatorio**
- Dado una actividad pendiente con recordatorio de 1 día antes, cuando llega ese momento, entonces el móvil muestra la notificación local y la web muestra el aviso si la pestaña está abierta; si la actividad se completa antes, no se muestra.

**CA-08: Todo el día y hora de fin**
- Dado un examen de 10:00 a 12:00, cuando el usuario lo crea con hora de fin, entonces el calendario lo muestra con esa duración y no aparece como atrasado hasta las 12:00.
- Dado una actividad de todo el día, entonces no aparece como atrasada hasta que termine ese día en la zona horaria del usuario.

**CA-09: Vista Hoy**
- Cuando el usuario abre la aplicación, entonces ve las actividades de hoy y las atrasadas, sin necesidad de navegar.

**CA-10: Eliminar cuenta**
- Cuando el usuario confirma la eliminación de su cuenta con su contraseña, entonces sus sesiones activas y su enlace ICS se revocan de inmediato y la cuenta entra en período de gracia (30 días por defecto). Si cancela la solicitud dentro del plazo, recupera su cuenta sin pérdida de datos; si vence el plazo sin cancelación, todos sus datos se borran de forma definitiva y no puede volver a iniciar sesión con esa cuenta.

**CA-11: Exportar datos**
- Cuando el usuario solicita exportar sus datos, entonces recibe un archivo con sus cursos y actividades.

**CA-12: Términos y edad mínima**
- Dado un usuario que no acepta los términos o no confirma tener al menos 18 años, cuando intenta registrarse, entonces el registro no se completa.

**CA-13: Enlace ICS**
- Dado un usuario con actividades pendientes, cuando agrega su enlace ICS a Google Calendar, entonces ve esas actividades en ese calendario.
- Cuando regenera el enlace, el anterior deja de funcionar.

**CA-14: Caché de lectura**
- Dado un usuario que ya abrió la agenda, cuando abre la aplicación sin conexión, entonces ve la última agenda con la hora de su actualización y no puede editarla.

**CA-15: Página inicial pública (Landing web)**
- Dado un visitante sin sesión iniciada, cuando abre la raíz web (`/`), entonces visualiza la página inicial informativa de Semestr (en español, responsiva y compatible con modo claro/oscuro) con accesos directos a `/login` y `/register`, sin ser redirigido de golpe al formulario de inicio de sesión.
- Dado un usuario con sesión activa, cuando abre la raíz web (`/`), entonces accede directamente a la vista **Hoy** (`CA-09`); las rutas protegidas (`/agenda`, `/calendar`, `/courses`, `/profile`) siguen requiriendo autenticación y redirigen a `/login` si no hay sesión.

---


## 5. Requerimientos no funcionales

| ID | Categoría | Requerimiento |
|---|---|---|
| RNF-01 | Seguridad | Contraseñas almacenadas con hash (BCrypt o Argon2) |
| RNF-02 | Seguridad | Comunicación exclusivamente por HTTPS |
| RNF-03 | Seguridad | Access token JWT de corta duración (~15 min) y refresh token rotativo |
| RNF-04 | Seguridad | Un usuario nunca puede acceder a datos de otro (validación de propiedad en cada endpoint) |
| RNF-05 | Seguridad | Validación de entradas en el servidor, protección contra inyección SQL y XSS |
| RNF-06 | Seguridad | CORS restringido a los orígenes del front web |
| RNF-07 | Rendimiento | Respuestas de la API < 500 ms en consultas normales |
| RNF-08 | Rendimiento | Paginación en listados; consulta de calendario por rango de fechas |
| RNF-09 | Compatibilidad | Web: últimas versiones de Chrome, Firefox, Safari y Edge |
| RNF-10 | Compatibilidad | Móvil: Android 8+ e iOS 13+ |
| RNF-11 | Usabilidad | Diseño responsivo en web; interfaz en español |
| RNF-12 | Mantenibilidad | API versionada (`/api/v1`) y documentada con OpenAPI, que es la fuente de verdad de los contratos |
| RNF-13 | Mantenibilidad | Migraciones de base de datos versionadas (Flyway) |
| RNF-14 | Calidad | Pruebas unitarias, de arquitectura y de integración en backend (cobertura objetivo ≥ 80 % con JaCoCo y Quality Gate de SonarQube) |
| RNF-15 | Datos | Fechas guardadas en UTC; conversión a la zona horaria del usuario en el cliente |
| RNF-16 | Disponibilidad | Respaldos automáticos diarios de la base de datos |
| RNF-17 | Evolución | El diseño de datos y de la API debe permitir incorporar horario, períodos, importación, notas, enlaces, subtareas, proyectos, programas, adjuntos y grupos de estudio sin romper clientes existentes (ver sección 8) |
| RNF-18 | Mantenibilidad | Los textos de la interfaz se externalizan (i18n) en web y móvil, para poder adaptar el vocabulario por nivel educativo y añadir idiomas |
| RNF-19 | Evolución | Los identificadores son UUID generables en el cliente, y todas las tablas de dominio llevan `updated_at` y `deleted_at`, para facilitar el modo offline futuro |
| RNF-20 | Privacidad | Cumplimiento de la normativa local de protección de datos personales; los datos del usuario son exportables y eliminables (PRV-01, PRV-02) |
| RNF-21 | Seguridad | El enlace ICS usa un token aleatorio de al menos 128 bits, guardado como hash, revocable y con límite de peticiones |

---

## 6. Arquitectura y datos del MVP

### 6.1 Arquitectura
```
┌──────────────────┐     ┌──────────────────┐
│  Web (React)     │     │ Móvil (Flutter)  │
└────────┬─────────┘     └────────┬─────────┘
         │      HTTPS + JWT       │
         └───────────┬────────────┘
                     ▼
        ┌─────────────────────────┐
        │  API REST (Spring Boot) │
        └────────────┬────────────┘
                     ▼
              ┌─────────────┐
              │ PostgreSQL  │
              └─────────────┘
```

### 6.2 Stack tecnológico

#### Backend (`backend/`)
| Componente | Tecnología | Estado en `backend/pom.xml` |
|---|---|---|
| Lenguaje / versión | Java 21 (LTS) *(compatible con futura migración a Java 25 LTS)* | Configurado (`21`) |
| Framework | Spring Boot 4.2.x (última patch; `4.1.3` como alternativa conservadora) | Configurado (`4.2.0`) |
| Arquitectura | **Monolito modular + Arquitectura Hexagonal (Puertos y Adaptadores)** con Spring Modulith `2.2.0` GA (`core`, `jpa`, `observability`, `actuator`, `test`) | Configurado (`2.2.0`) |
| Módulos Spring | Spring Web MVC (`spring-boot-starter-webmvc`), Spring Data JPA, Spring Security, Validation, Actuator | Configurado |
| Autenticación | JWT con Nimbus vía `spring-boot-starter-oauth2-resource-server` (compatible con Jackson 3 y preparado para microservicios/JWKS) | Configurado |
| Migraciones | Flyway 12 (`spring-boot-starter-flyway` + `flyway-database-postgresql`, soporte nativo PostgreSQL 18) | Configurado |
| Documentación API | `springdoc-openapi-starter-webmvc-ui` 3.2.1 (OpenAPI 3 + Swagger UI) | Configurado |
| Productividad / Mapeo | Java 21 `record` (DTOs, comandos, eventos) y mappers explícitos; Lombok opcional (sin `@Data` en entidades JPA ni `@Jacksonized` con Jackson 3) | Configurado |
| Entorno local | `spring-boot-docker-compose` (`backend/compose.yaml`, `postgres:18`) + `TestBackendApplication` | Configurado |
| Pruebas | JUnit 5, Mockito, ArchUnit (`ModularityTests` + `HexagonalArchitectureTests`), `spring-boot-starter-*-test`, `spring-modulith-starter-test`, Testcontainers 2.x (PostgreSQL 18) | Configurado |
| Build | Maven (`com.semestr:backend`, Maven Wrapper `./mvnw`) | Configurado |

**Estructura de paquetes (Spring Modulith + Arquitectura Hexagonal, lista para microservicios):**
```
com.semestr.backend
├── auth
├── user
├── course
├── activity
├── calendar        (exportación ICS de solo lectura)
├── shared          (@ApplicationModule(type = Type.OPEN): errores, seguridad, OpenAPI, reloj UTC)
└── BackendApplication.java
```
Estructura interna de cada módulo de dominio (`<module>`):
```
com.semestr.backend.<module>
├── package-info.java              (@ApplicationModule)
├── api/                           (@NamedInterface("api"): único contrato público, DTOs y eventos de dominio)
├── domain/                        (Java puro sin Spring/JPA/Jackson: modelos, reglas RN-xx, port/in y port/out)
├── application/                   (casos de uso implementando port/in, orquestación transaccional)
└── infrastructure/                (adaptadores: adapter/in/web, adapter/in/event, adapter/out/persistence)
```
**Preparación para microservicios:**
- **Límites verificados en pruebas:** `ModularityTests` (`ApplicationModules.verify()`) valida que ningún módulo importe internos de otro, y `HexagonalArchitectureTests` (ArchUnit) garantiza que `domain/` no dependa de Spring/JPA/Jackson y que las entidades `@Entity` vivan solo en `infrastructure/adapter/out/persistence/`.
- **Propiedad de datos por módulo:** cada módulo gestiona únicamente sus tablas; las referencias a otros módulos se modelan por `UUID` (nunca `@ManyToOne` entre entidades JPA de módulos distintos).
- **Transactional Outbox listo para broker:** los eventos de dominio entre módulos se persisten en `event_publication` (`V1__init_event_publication.sql`) vía `spring-modulith-starter-jpa`, permitiendo externalizarlos luego a Kafka/RabbitMQ sin tocar `domain/` ni `application/`.
- En la evolución se añaden módulos nuevos (`schedule`, `period`, `importing`, `grading`, `link`, `subtask`, `project`, `program`, `notification`, `attachment`, `studygroup`) sin acoplar los existentes.

#### Web (`web/`)
| Componente | Tecnología | Notas |
|---|---|---|
| Runtime | Node.js 26 LTS | Alternativa segura: Node.js 24 LTS si algún paquete aún no soporta 26 |
| Lenguaje | TypeScript 6.x | Posponer TypeScript 7 (nativo) hasta soporte completo en ESLint y tooling |
| Framework | React 19.3.x | Última rama estable de React |
| Build | Vite 8.x | Bundler Rolldown integrado |
| Calendario | FullCalendar | |
| Datos / caché | TanStack Query | |
| Formularios | React Hook Form + Zod | |
| Rutas | React Router | |
| Estilos | Tailwind CSS o MUI | |
| Fechas | date-fns o Day.js | |

#### Móvil (`mobile/`)
| Componente | Tecnología | Notas |
|---|---|---|
| Framework | Flutter 3.50.x (Dart 3.14) | Última rama estable |
| Estado | Riverpod o Bloc | |
| HTTP | Dio (con interceptor para refresh token) | |
| Navegación | go_router | |
| Calendario | table_calendar | |
| Almacenamiento seguro | flutter_secure_storage | |
| Notificaciones locales | flutter_local_notifications | |
| Cliente API | Generado desde OpenAPI (opcional) | |

#### Infraestructura, calidad y CI/CD
| Componente | Opción |
|---|---|
| Base de datos | **Neon** (PostgreSQL 18 gestionado para staging y producción); en local y CI se mantiene `postgres:18` fijado en `backend/compose.yaml` y `TestcontainersConfiguration.java` (migración futura a 19 sin fricción) |
| Contenedores | Docker (build multi-stage en `backend/Dockerfile`) + Docker Compose (`backend/compose.yaml`, integrado con `spring-boot-docker-compose`) |
| Gestión de proyecto | **Jira** (épicas por release R1–R6, historias vinculadas a códigos `AUT`/`CUR`/`ACT` y trazabilidad en ramas/commits/PRs) |
| CI/CD | **GitHub Actions** (pipeline en etapas: pruebas unitarias/integración/arquitectura + JaCoCo → SonarQube → pruebas funcionales Playwright → pruebas de rendimiento JMeter → seguridad OWASP → build de imagen Docker → despliegue) |
| Calidad y pruebas QA | **JaCoCo** (cobertura ≥ 80 %, alineada con `RNF-14`), **SonarQube** (SAST y Quality Gate *Sonar way*), **Playwright** (funcionales E2E), **JMeter** (rendimiento `RNF-07` < 500 ms), **OWASP** (Dependency-Check SCA y ZAP DAST) |
| Despliegue backend | **Render** (desplegando la imagen Docker de `backend/Dockerfile` conectada a Neon PostgreSQL 18) |
| Despliegue web | **Vercel** (despliegue del cliente estático `web/`) |
| Almacenamiento de archivos (R6) | **Cloudinary** (previsto para adjuntos `ADJ` en R6, encapsulado detrás de un puerto/interfaz de almacenamiento hexagonal) |

### 6.3 Modelo de datos (PostgreSQL)

**Campos comunes** en todas las tablas de dominio: `id` (UUID, generable en el cliente), `created_at`, `updated_at` y `deleted_at` (borrado lógico; las consultas lo excluyen). Las restricciones de unicidad (correo, nombre de período o de programa, etc.) se aplican solo a las filas no eliminadas. La eliminación de cuenta (`PRV-01`) inicia un período de gracia configurable (30 días por defecto) antes de ejecutar el borrado físico definitivo.

#### `users`
| Campo | Tipo | Notas |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(150) | UNIQUE, NOT NULL |
| password_hash | VARCHAR(255) | NOT NULL |
| timezone | VARCHAR(50) | Por defecto `America/Lima` |
| education_level | VARCHAR(15) | Nullable: `UNIVERSIDAD`, `INSTITUTO`, `MAESTRIA`, `DOCTORADO`, `OTRO` |
| default_reminder_minutes | INT | Anticipación por defecto del recordatorio; nullable (sin recordatorio) |
| calendar_token_hash | VARCHAR(64) | Hash del token del enlace ICS; nullable |
| deletion_requested_at | TIMESTAMPTZ | Fecha de solicitud de eliminación (`PRV-01`); nullable |
| deletion_scheduled_at | TIMESTAMPTZ | Fecha programada de borrado definitivo (`deletion_requested_at` + período de gracia, por defecto 30 días); nullable |

#### `courses`
| Campo | Tipo | Notas |
|---|---|---|
| user_id | FK → users | NOT NULL |
| name | VARCHAR(120) | NOT NULL |
| code | VARCHAR(30) | |
| professor | VARCHAR(120) | |
| period | VARCHAR(30) | Texto informativo (ej. `2026-II`, `Ciclo III`); se reemplazará por una relación en R2 |
| description | TEXT | Opcional (nullable) |
| color | VARCHAR(7) | Hex, ej. `#3B82F6` |
| archived | BOOLEAN | Por defecto `false` |

#### `activities`
| Campo | Tipo | Notas |
|---|---|---|
| user_id | FK → users | NOT NULL |
| course_id | FK → courses | Nullable |
| title | VARCHAR(200) | NOT NULL |
| description | TEXT | |
| type | VARCHAR(20) | `TAREA`, `EXAMEN`, `PROYECTO`, `EXPOSICION`, `OTRO` |
| due_date | TIMESTAMPTZ | NOT NULL (fecha y hora de entrega o inicio) |
| end_date | TIMESTAMPTZ | Nullable; ≥ `due_date` |
| all_day | BOOLEAN | Por defecto `false`; si es `true` la hora se ignora |
| priority | VARCHAR(10) | `BAJA`, `MEDIA`, `ALTA` |
| status | VARCHAR(15) | `PENDIENTE`, `COMPLETADA` |
| completed_at | TIMESTAMPTZ | Nullable |
| remind_before_minutes | INT | Nullable; si es null se usa el valor por defecto del usuario |

#### `refresh_tokens`
| Campo | Tipo | Notas |
|---|---|---|
| user_id | FK → users | |
| token_hash | VARCHAR(255) | |
| expires_at | TIMESTAMPTZ | |
| revoked | BOOLEAN | |

#### Índices recomendados
- `activities (user_id, due_date)`
- `activities (user_id, status)`
- `activities (user_id, course_id)`
- `courses (user_id)`

### 6.4 API REST (`/api/v1`)

| Módulo | Método | Ruta | Descripción |
|---|---|---|---|
| Auth | POST | `/auth/register` | Registro |
| Auth | POST | `/auth/login` | Inicio de sesión |
| Auth | POST | `/auth/refresh` | Renovar access token |
| Auth | POST | `/auth/logout` | Cerrar sesión |
| Usuario | GET | `/users/me` | Perfil |
| Usuario | PATCH | `/users/me` | Actualizar perfil, zona horaria, nivel educativo y recordatorio por defecto |
| Usuario | GET | `/users/me/export` | Exportar todos los datos (JSON) |
| Usuario | DELETE | `/users/me` | Solicitar eliminación de la cuenta (confirma contraseña, revoca sesiones/ICS e inicia período de gracia) |
| Usuario | POST | `/users/me/cancel-deletion` | Cancelar la solicitud de eliminación dentro del período de gracia |
| Usuario | POST | `/users/me/calendar-token` | Generar o regenerar el token del enlace ICS |
| Usuario | DELETE | `/users/me/calendar-token` | Revocar el enlace ICS |
| Calendario | GET | `/calendar/{token}.ics` | Calendario ICS de solo lectura (autenticación por token, sin sesión) |
| Cursos | GET | `/courses` | Listar (opcional `?archived=`) |
| Cursos | POST | `/courses` | Crear |
| Cursos | GET | `/courses/{id}` | Detalle |
| Cursos | PATCH | `/courses/{id}` | Editar / archivar |
| Cursos | DELETE | `/courses/{id}` | Eliminar |
| Actividades | GET | `/activities` | Listar con filtros y paginación |
| Actividades | POST | `/activities` | Crear |
| Actividades | GET | `/activities/{id}` | Detalle |
| Actividades | PATCH | `/activities/{id}` | Editar |
| Actividades | DELETE | `/activities/{id}` | Eliminar |
| Actividades | POST | `/activities/{id}/complete` | Marcar como completada |
| Actividades | POST | `/activities/{id}/reopen` | Reabrir |

**Parámetros de `GET /activities`:** `status`, `overdue` (boolean), `course_id`, `type`, `priority`, `from`, `to` (rango para calendario), `q` (búsqueda), `page`, `size`, `sort`.

**Formato de errores:**
```json
{
  "timestamp": "2026-10-25T14:30:00Z",
  "status": 400,
  "error": "VALIDATION_ERROR",
  "message": "El título es obligatorio",
  "path": "/api/v1/activities"
}
```

### 6.5 Pantallas del MVP (web y móvil)
1. Registro
2. Inicio de sesión
3. **Hoy** (pantalla de inicio: hoy y atrasadas)
4. Agenda (lista agrupada: atrasadas, hoy, próximas)
5. Calendario (mes, semana, día)
6. Crear / editar actividad (con captura rápida)
7. Detalle de actividad
8. Lista de cursos
9. Crear / editar curso
10. Actividades completadas
11. Perfil y ajustes (zona horaria, nivel educativo, recordatorios, calendario externo con enlace ICS, cambiar contraseña, exportar datos, eliminar cuenta, cerrar sesión)

En el móvil, las pantallas de agenda, calendario y Hoy muestran un indicador de "sin conexión" con la hora de la última actualización (VIS-11).

---

## 7. Evolución (R2 a R6): una épica por tema

Esta sección **no forma parte del MVP**. Describe cómo crecerá el sistema, para que el MVP se diseñe sin cerrarle el camino (ver sección 8). Las épicas están ordenadas por release. Cada una indica su objetivo, requerimientos, reglas, datos, API, pantallas, criterios de aceptación, fuera de alcance y migración.

| Sección | Épica | Release |
|---|---|---|
| 7.1 | Horario de clases (`HOR`) | R2 |
| 7.2 | Períodos académicos (`PER`) | R2 |
| 7.3 | Importación de actividades (`IMP`) | R2 (CSV/ICS) y R6 (IA) |
| 7.4 | Gestión de notas (`NOT`) | R3 |
| 7.5 | Enlaces en actividades (`ENL`) | R3 |
| 7.6 | Subtareas (`SUB`) | R4 |
| 7.7 | Gestión de proyectos (`PRY`) | R4 y R6 |
| 7.8 | Programas académicos (`PRG`) | R4 |
| 7.9 | Adaptación por nivel educativo (`NIV`) | R5 |
| 7.10 | Notificaciones push remotas (`PSH`) | R2 (adelantado desde R5) |
| 7.11 | Modo offline y sincronización (`OFF`) | R5 |
| 7.12 | Archivos adjuntos (`ADJ`) | R6 |
| 7.13 | Grupos de estudio y colaboración grupal (`GRP`) | R6 |

**Jerarquía final del dominio:**
```
Usuario
├── Programa académico (7.8)
│   └── Período académico (7.2)
│       └── Curso
│           ├── Sesiones de clase / horario (7.1)
│           ├── Estructura de notas (7.4)
│           ├── Actividad ── Subtareas (7.6) · Enlaces (7.5) · Adjuntos (7.12)
│           └── Proyecto académico (7.7) → Tareas (actividades)
├── Grupo de estudio (7.13, R6)
│   ├── Actividades grupales ("para todos")
│   └── Proyecto grupal (7.7 + 7.13) → Tareas asignables por integrante
├── Proyecto personal (7.7, R6) → Tareas (actividades)
└── Proyecto laboral  (7.7, R6) → Tareas (actividades)
```

---

### 7.1 Horario de clases (`HOR`) · R2

**Objetivo:** que el usuario cargue su horario semanal de clases y lo vea junto a sus actividades en el calendario y en la vista "Hoy". Una agenda académica sin las clases queda incompleta.

> Las clases del horario **no son actividades**: no se completan ni se marcan como atrasadas.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| HOR-01 | Definir sesiones de clase de un curso: día de la semana, hora de inicio y fin, lugar o aula (opcional) y modalidad (`PRESENCIAL`, `VIRTUAL`, `HIBRIDA`) | M |
| HOR-02 | Las sesiones aparecen en el calendario (mes, semana y día) y en la vista "Hoy", diferenciadas de las actividades | M |
| HOR-03 | Las sesiones se repiten cada semana entre una fecha de inicio y una de fin; por defecto, las fechas del período del curso | M |
| HOR-04 | Cancelar o mover una sesión puntual (feriado, clase reprogramada) sin alterar el resto de la serie | S |
| HOR-05 | Editar o eliminar la serie completa o solo una sesión | S |
| HOR-06 | Vista semanal tipo horario (grilla) | S |
| HOR-07 | Recordatorio opcional antes de cada clase | C |
| HOR-08 | Widget "Hoy" en el móvil con las clases y las actividades del día | C |

#### Reglas de negocio
1. Una sesión pertenece a un curso y, por tanto, a su período.
2. Cada día de la semana en que se dicta el curso es una sesión distinta (lunes y miércoles son dos sesiones).
3. Cancelar o mover una sesión crea una **excepción** para esa fecha; la serie original no cambia.
4. Las sesiones no tienen estado de completado y no cuentan como pendientes ni atrasadas.
5. Las horas se interpretan en la zona horaria del usuario.
6. Archivar un curso oculta sus sesiones del calendario; finalizar el período las conserva en el historial.
7. Las sesiones se incluyen también en el enlace ICS (VIS-10).

#### Modelo de datos
**`class_sessions`**: course_id, weekday, start_time, end_time, start_date, end_date, location, modality, notes.
**`class_session_exceptions`**: session_id, date, type (`CANCELADA` | `MOVIDA`), new_start_time, new_end_time, new_location.
Índices: `class_sessions (course_id)` y `class_session_exceptions (session_id, date)`.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/courses/{id}/sessions` | Listar sesiones del curso |
| POST | `/courses/{id}/sessions` | Crear sesión |
| PATCH | `/sessions/{id}` | Editar la serie |
| DELETE | `/sessions/{id}` | Eliminar la serie |
| POST | `/sessions/{id}/exceptions` | Cancelar o mover una fecha |
| DELETE | `/session-exceptions/{id}` | Revertir una excepción |
| GET | `/schedule` | Ocurrencias de clases en un rango (`from`, `to`), con excepciones aplicadas |

#### Pantallas nuevas
Horario semanal (grilla), formulario de sesión con selección de días, detalle de clase y gestión de excepciones.

#### Criterios de aceptación
- **CA-HOR-01:** Dado un curso con clases los lunes y miércoles de 08:00 a 10:00, el calendario muestra esas dos sesiones cada semana del período.
- **CA-HOR-02:** Cuando el usuario cancela la clase de un lunes concreto, solo esa fecha desaparece y el resto de la serie permanece.
- **CA-HOR-03:** Las clases no aparecen en "atrasadas" ni pueden marcarse como completadas.

#### Fuera de alcance de esta épica
Actividades recurrentes generales (backlog), control de asistencia e importación del horario desde sistemas de la institución.

#### Migración desde el MVP
No requiere migración de datos. Depende de que los períodos (7.2) estén disponibles en el mismo release.

---

### 7.2 Períodos académicos (`PER`) · R2

**Objetivo:** que el usuario pueda llevar cursos distintos en cada período (semestre, ciclo, trimestre, módulo, año) sin perder el registro de los anteriores.

> **Terminología:** el sistema trata este concepto como **período académico** con tipo configurable. En la interfaz se muestra con la etiqueta de su tipo ("semestre", "ciclo", "módulo"...), ver NIV-02 (R5); hasta entonces se usa el término genérico "período".

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| PER-01 | Crear un período con nombre (ej. `2026-II`), tipo (`SEMESTRE`, `TRIMESTRE`, `CICLO`, `MODULO`, `ANUAL`, `PERSONALIZADO`), fecha de inicio y fecha de fin | M |
| PER-02 | Listar, editar y eliminar períodos propios | M |
| PER-03 | Cada curso y cada actividad académica pertenecen a un único período; un curso que se repite en otro período se registra como curso nuevo | M |
| PER-04 | Existe un único **período activo** a la vez; el usuario puede cambiarlo | M |
| PER-05 | Crear y activar un nuevo período sin perder datos de los anteriores | M |
| PER-06 | Finalizar un período: pasa a `FINALIZADO`, queda como historial consultable y deja de aparecer en la agenda por defecto | M |
| PER-07 | Al finalizar con actividades pendientes, permitir: dejarlas como están, marcarlas como completadas o moverlas al nuevo período | S |
| PER-08 | Consultar el historial de cualquier período (cursos y actividades) | M |
| PER-09 | Selector de período en agenda, calendario y cursos; opción "Todos los períodos" | M |
| PER-10 | Copiar cursos de un período anterior a uno nuevo (solo cursos, sin actividades) | S |
| PER-11 | Al eliminar un período, advertir cuántos cursos y actividades se eliminarán y exigir confirmación; se recomienda finalizar en lugar de eliminar | S |

#### Reglas de negocio
1. Todo curso y toda actividad académica pertenecen a un período; si no se indica, se asigna el período activo. Las actividades de proyectos personales o laborales (7.7, R6) no pertenecen a ningún período.
2. Máximo un período activo por usuario (por programa, cuando existan programas, 7.8).
3. Un período finalizado conserva todos sus datos; crear o activar otro período nunca los modifica.
4. Las actividades pendientes de un período finalizado no aparecen en la agenda por defecto, pero no se pierden ni se eliminan.
5. El curso de una actividad debe pertenecer al mismo período que la actividad.
6. El nombre del período es único por usuario (o por programa).
7. Las fechas de un período no deben solaparse con las de otro del mismo usuario (advertencia, no bloqueo).
8. Las sesiones de clase del horario (7.1) pertenecen a un curso y siguen a su período: se conservan en el historial al finalizarlo y se copian, sin las excepciones, al copiar cursos (PER-10).

#### Modelo de datos
**`academic_periods`**: user_id, name, period_type, start_date, end_date, status (`ACTIVO` | `FINALIZADO`), is_current.
Índice único parcial `(user_id) WHERE is_current = true` para garantizar un solo período activo.

**Cambios en tablas existentes:**
- `courses`: se reemplaza `period` (texto) por `period_id` (FK → academic_periods).
- `activities`: se agrega `period_id` (FK → academic_periods; obligatorio en R2 y nullable solo cuando existan proyectos personales y laborales, en R6).
- Nuevos índices: `courses (user_id, period_id)` y `activities (user_id, period_id, due_date)`.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/academic-periods` | Listar períodos |
| GET | `/academic-periods/current` | Período activo |
| POST | `/academic-periods` | Crear (opcional `activate=true`) |
| GET | `/academic-periods/{id}` | Detalle con conteo de cursos y actividades |
| PATCH | `/academic-periods/{id}` | Editar |
| POST | `/academic-periods/{id}/activate` | Establecer como activo |
| POST | `/academic-periods/{id}/finish` | Finalizar (`pendingStrategy`: `KEEP`, `COMPLETE`, `MOVE`; `targetPeriodId` si es `MOVE`) |
| POST | `/academic-periods/{id}/copy-courses` | Copiar cursos desde otro período |
| DELETE | `/academic-periods/{id}` | Eliminar con confirmación |

Nuevo filtro `period_id` en `GET /courses` y `GET /activities` (`current` para el período activo, `all` para todos). **Para no romper a los clientes existentes, el valor por defecto de la API es `all`**; los clientes nuevos envían `period_id=current` de forma explícita.

#### Pantallas nuevas
Lista de períodos (activo e historial), crear/editar período (con opción de copiar cursos), finalizar período (resumen de pendientes) y selector de período en el encabezado de agenda, calendario y cursos.

#### Criterios de aceptación
- **CA-PER-01:** Dado `2026-I` con cursos y actividades, cuando el usuario crea y activa `2026-II`, la agenda muestra el período nuevo vacío y `2026-I` conserva todos sus datos consultables.
- **CA-PER-02:** Al activar un período, el anterior deja de estar activo; nunca hay dos activos.
- **CA-PER-03:** Al finalizar un período con 3 pendientes, el sistema ofrece dejarlas, completarlas o moverlas, y aplica la opción sin eliminar ninguna.
- **CA-PER-04:** Al copiar cursos a un período nuevo se crean cursos nuevos sin actividades y los originales permanecen intactos.

#### Migración desde el MVP
1. Crear un período por cada valor distinto del campo de texto `courses.period` del usuario (tipo `SEMESTRE` por defecto); los cursos sin valor se asignan a un período "Sin clasificar".
2. Asociar cada curso a su período y cada actividad al período de su curso; las actividades sin curso se asignan al período activo o al de "Sin clasificar".
3. Marcar como activo el período más reciente (o el que contenga la fecha actual).
4. Eliminar la columna de texto `courses.period` en una migración posterior, una vez verificado el resultado.
5. Los clientes antiguos que no envíen `period_id` seguirán funcionando, porque el backend asignará por defecto el período activo.

---

### 7.3 Importación de actividades (`IMP`) · R2 (CSV/ICS) y R6 (IA, evolución futura)

**Objetivo:** reducir el esfuerzo de cargar fechas al inicio de cada ciclo. En **R2** se cubre la importación determinista desde archivos **CSV e ICS**; la extracción de sílabos con IA y la captura en lenguaje natural quedan diferidas a **R6 (evolución futura)** al no ser prioritarias actualmente.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad | Rel. |
|---|---|---|---|
| IMP-01 | Importar actividades desde un archivo CSV (con plantilla descargable), con vista previa y elección del curso | M | R2 |
| IMP-02 | Importar actividades desde un archivo ICS | S | R2 |
| IMP-03 | Importar el sílabo (PDF o texto) y extraer con IA las fechas de entregas y exámenes, que el usuario **revisa y confirma antes de guardar** | C | R6 |
| IMP-04 | **Captura en lenguaje natural:** escribir una frase (por ejemplo, "examen de cálculo viernes 10am") y obtener una actividad propuesta, editable antes de guardar | C | R6 |
| IMP-05 | Detectar posibles duplicados al importar (mismo título y fecha) y permitir omitirlos | S | R2 |
| IMP-06 | Deshacer una importación completa (eliminar de una vez todas las actividades creadas por ese lote) | S | R2 |
| IMP-07 | Indicar en la vista previa qué campos tienen baja confianza o no se pudieron interpretar | C | R6 |

#### Reglas de negocio
1. **Nada se guarda sin confirmación:** toda importación y toda interpretación con IA muestra primero una vista previa editable.
2. El contenido del documento es **dato, nunca instrucciones**: la IA solo propone actividades y no ejecuta acciones ni cambia datos por sí misma.
3. Antes del primer uso de IA, la aplicación informa que el contenido del sílabo se envía a un servicio externo y pide consentimiento. Se envía solo el contenido necesario.
4. El archivo del sílabo no se conserva después de procesarlo, salvo que el usuario lo adjunte aparte (7.12).
5. Límites por defecto (configurables): 10 MB y 30 páginas por documento, y una cuota mensual de documentos por usuario, por el costo de la IA.
6. Las fechas relativas ("el viernes", "mañana") se interpretan en la zona horaria del usuario y en español.
7. Cada importación crea un **lote** que permite deshacerla.
8. Las llamadas a servicios de IA las hace el backend, nunca el cliente.

#### Modelo de datos
**`import_batches`**: user_id, source (`CSV` | `ICS` | `SILABO` | `TEXTO`), status (`VISTA_PREVIA` | `CONFIRMADO` | `DESHECHO`), created_count.
**Cambio en `activities`:** se agrega `import_batch_id` (FK nullable).

#### API
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/imports` | Subir archivo o texto; devuelve el lote y las actividades propuestas (vista previa) |
| POST | `/imports/{id}/confirm` | Confirmar las actividades elegidas y editadas |
| DELETE | `/imports/{id}` | Deshacer el lote |
| POST | `/activities/parse` | Interpretar una frase en lenguaje natural y devolver una propuesta |

#### Pantallas nuevas
Asistente de importación en tres pasos (elegir origen, revisar y editar, confirmar), campo de captura en lenguaje natural en la pantalla de crear actividad y aviso de consentimiento de IA.

#### Criterios de aceptación
- **CA-IMP-01:** Dado un CSV con 10 filas, cuando el usuario lo importa y confirma, se crean 10 actividades en el curso elegido; si las deshace, las 10 desaparecen.
- **CA-IMP-02:** Dado un sílabo en PDF, el sistema propone actividades y no guarda ninguna hasta que el usuario confirma.
- **CA-IMP-03:** Cuando el usuario escribe "examen de cálculo viernes 10am", se propone un examen del curso "Cálculo" el próximo viernes a las 10:00, editable antes de guardar.
- **CA-IMP-04:** Un documento que contiene texto con instrucciones dirigidas a la IA no altera ningún dato ni provoca acciones adicionales.

#### Fuera de alcance de esta épica
Importar notas desde la plataforma de la universidad, leer el sílabo desde un enlace y almacenar los documentos.

#### Migración desde el MVP
No requiere migración de datos.

---

### 7.4 Gestión de notas por curso (`NOT`) · R3

**Objetivo:** que el usuario registre y calcule las notas de cada curso según el esquema de evaluación de su institución, con componentes y porcentajes ajustables, nota mínima aprobatoria, promedio ponderado y respuesta a la pregunta "¿qué necesito para aprobar?". Las notas pueden nacer de las actividades de la agenda o crearse de forma independiente.

#### Estructura de evaluación de un curso
El curso tiene una lista de **componentes** con nombre, tipo y peso (práctica, laboratorio, trabajo, examen, participación, etc.). Los componentes pueden agruparse en **fases** opcionales (fase, unidad, bimestre), cada una con su peso en la nota final.

```
Con fases                                 Sin fases
Curso                                     Curso
├── Fase 1 (peso en la nota final)        ├── Práctica        (peso en la nota final)
│   ├── Examen parcial (peso en la fase)  ├── Laboratorio     (peso en la nota final)
│   └── Permanente     (peso en la fase)  ├── Trabajo final   (peso en la nota final)
├── Fase 2 ...                            └── Examen final    (peso en la nota final)
└── Fase N ...
```

Cada componente puede ingresarse directamente o **componerse de notas individuales** (`grade_items`), las cuales pueden:
- **Vincularse a una actividad** existente en la agenda (tarea, examen, proyecto, etc.), o
- **Crearse como nota nueva**, sin actividad asociada (por ejemplo, una práctica calificada o una participación).

La plantilla inicial confirmada es **"Examen (parcial) + Permanente por fase"**, con porcentajes/pesos editables en los tres niveles (peso de cada fase en la nota final, peso de cada componente dentro de su fase y peso de cada nota individual dentro del componente, validando suma del 100 %); el usuario puede ajustarla o reemplazarla por componentes libres.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| NOT-01 | Definir los componentes de evaluación de un curso con nombre, tipo y peso (crear, renombrar, reordenar, eliminar) | M |
| NOT-02 | Agrupar componentes en fases opcionales con nombre editable (fase, unidad, bimestre) | M |
| NOT-03 | Partir de la plantilla "Examen (parcial) + Permanente por fase", eligiendo el número de fases | M |
| NOT-04 | Ajustar el **porcentaje de cada fase** en la nota final del curso | M |
| NOT-05 | Ajustar el **porcentaje de cada componente** (dentro de su fase o, sin fases, en la nota final) | M |
| NOT-06 | Ajustar la **nota mínima aprobatoria** del curso | M |
| NOT-07 | Configurar la escala de notas del curso (por defecto 0–20; editable) | S |
| NOT-08 | Registrar la nota de un componente directamente, cuando no se desglosa | M |
| NOT-09 | Componer un componente a partir de notas individuales, cada una con su peso (o con pesos iguales) | M |
| NOT-10 | Crear una nota individual vinculándola a una **actividad existente**; el nombre se toma del título de la actividad | M |
| NOT-11 | Crear una nota individual **nueva**, sin actividad asociada | M |
| NOT-12 | Al marcar una actividad vinculada como completada, sugerir al usuario registrar su nota | S |
| NOT-13 | Registrar una nota individual con puntaje obtenido y puntaje máximo (se normaliza a la escala del curso) | S |
| NOT-14 | Calcular automáticamente la nota de cada componente, de cada fase y la **nota final** del curso | M |
| NOT-15 | Mostrar el estado del curso: `EN CURSO`, `APROBADO` o `DESAPROBADO` según la nota mínima aprobatoria | M |
| NOT-16 | Mostrar el **promedio actual** con las notas ya registradas y la **nota proyectada** | S |
| NOT-17 | Calcular **qué nota se necesita en lo que falta** para alcanzar la nota mínima aprobatoria, indicando si todavía es posible | M |
| NOT-18 | Validar que los porcentajes sumen 100 % en cada nivel (fases, componentes y notas individuales) y advertir cuando no sea así | M |
| NOT-19 | Configurar la regla de redondeo de la nota final (por ejemplo, redondear solo al final, o a 0 o 1 decimal) | C |
| NOT-20 | Copiar la estructura de evaluación de un curso a otro (sin las notas) | C |
| NOT-21 | Si se elimina una actividad vinculada, conservar la nota individual y desvincularla, previa confirmación | S |
| NOT-22 | Indicar los **créditos** de cada curso y calcular el **promedio ponderado del período** | S |
| NOT-23 | Calcular el promedio ponderado acumulado de un programa (cuando existan programas, 7.8) | C |

#### Reglas de negocio y de cálculo
1. La configuración (componentes, fases, porcentajes, nota mínima y escala) es **por curso**, porque cada institución y docente la define distinto.
2. **Porcentajes:** deben sumar 100 % entre las fases de un curso (si las hay), entre los componentes de cada fase (o entre todos los componentes, si no hay fases) y entre las notas individuales de un componente. Si no suman 100 %, el sistema muestra una advertencia y la nota final se marca como "configuración incompleta". Un curso no mezcla componentes sueltos con componentes en fases.
3. **Nota de un componente:**
   - Con notas individuales: promedio ponderado de las que ya tienen puntaje, usando sus pesos renormalizados.
   - Sin notas individuales: el valor ingresado directamente.
   - Sin ningún dato: el componente queda "sin nota" y no entra al acumulado.
4. **Peso efectivo** de un componente: `peso_fase × peso_componente` si hay fases, o `peso_componente` si no las hay.
5. **Nota final:** suma de `nota_componente × peso_efectivo` de todos los componentes, disponible cuando todos tienen nota.
6. Una nota individual vinculada a una actividad pertenece al mismo curso que la actividad; una actividad no puede estar vinculada a más de una nota individual.
7. Una nota individual puede crearse sin puntaje (pendiente de calificar) y no cuenta en los cálculos hasta tener puntaje.
8. `APROBADO` si la nota final ≥ nota mínima aprobatoria; `DESAPROBADO` si todos los componentes tienen nota y la nota final < nota mínima, o si la nota mínima ya es inalcanzable; `EN CURSO` en cualquier otro caso.
9. Cambiar porcentajes, componentes o la nota mínima recalcula los resultados al instante sin borrar las notas ingresadas.
10. Valores por defecto sugeridos: escala 0–20, nota mínima aprobatoria 11, examen 40 % y permanente 60 % dentro de cada fase, fases con pesos iguales. Todos editables (ver también las plantillas por nivel, NIV-04, en R5).
11. Completar una actividad en la agenda **no** crea ni modifica notas automáticamente; solo sugiere registrarlas.
12. El **tipo** del componente (examen, práctica, laboratorio, etc.) solo sirve para etiquetar y sugerir valores; no cambia el cálculo.
13. **Promedio ponderado del período:** `Σ(nota_final_curso × créditos) / Σ créditos`, sobre los cursos con nota final y créditos indicados.

#### Fórmulas (ejemplo)
```
nota_componente   = Σ(nota_i × peso_i) / Σ(peso_i)               (sobre notas con puntaje)
puntos_acumulados = Σ(nota_componente × peso_efectivo)           (solo componentes con nota)
peso_evaluado     = Σ(peso_efectivo)                              (solo componentes con nota)
promedio_actual   = puntos_acumulados / peso_evaluado
nota_final        = puntos_acumulados                             (cuando peso_evaluado = 100 %)
nota_necesaria    = (nota_minima − puntos_acumulados) / (1 − peso_evaluado)
promedio_periodo  = Σ(nota_final_curso × créditos) / Σ(créditos)
```
Los pesos se expresan entre 0 y 1 en las fórmulas. Si `nota_necesaria` supera la escala máxima, la nota mínima ya es inalcanzable.

#### Modelo de datos
**`course_grading`** (1:1 con `courses`): course_id, scale_max (por defecto 20), min_passing_grade (por defecto 11), rounding_mode, decimals, credits (opcional).
**`grade_phases`**: course_id, name, position, weight (% de la nota final). Opcional.
**`grade_components`**: course_id, phase_id (nullable), name, kind (`EXAMEN` | `PRACTICA` | `LABORATORIO` | `TRABAJO` | `PARTICIPACION` | `OTRO`), position, weight (% en su fase o en la nota final), direct_score (nullable; se usa cuando no hay notas individuales).
**`grade_items`**: component_id, name, weight (% dentro del componente), score (nullable), max_score, activity_id (FK → activities, nullable y único).

**Notas sobre el modelo:**
- `grade_items.activity_id` es la única relación con la agenda; la tabla `activities` no se modifica.
- La nota final, de fase y de componente **se calculan, no se almacenan**, igual que el estado "atrasada".
- Índices: `grade_phases (course_id, position)`, `grade_components (course_id, phase_id, position)`, `grade_items (component_id)` y único parcial sobre `grade_items (activity_id) WHERE activity_id IS NOT NULL`.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/courses/{id}/grading` | Configuración y estructura completa (fases, componentes, notas) con resultados calculados |
| PUT | `/courses/{id}/grading` | Actualizar escala, nota mínima, créditos y redondeo |
| POST | `/courses/{id}/grading/apply-default` | Aplicar la plantilla base "Examen + Permanente por fase" (con número de fases) |
| POST | `/courses/{id}/phases` | Crear fase |
| PATCH | `/phases/{id}` | Editar nombre, orden o porcentaje |
| DELETE | `/phases/{id}` | Eliminar fase |
| POST | `/courses/{id}/components` | Crear componente (con `phaseId` opcional) |
| PATCH | `/components/{id}` | Editar nombre, tipo, porcentaje o nota directa |
| DELETE | `/components/{id}` | Eliminar componente |
| POST | `/components/{id}/items` | Crear nota individual (nueva) o vinculada (`activityId`) |
| PATCH | `/items/{id}` | Editar nombre, peso o puntaje |
| DELETE | `/items/{id}` | Eliminar nota individual |
| POST | `/courses/{id}/grading/copy` | Copiar estructura desde otro curso |
| GET | `/courses/{id}/grading/summary` | Promedio actual, nota proyectada, estado y nota necesaria |
| GET | `/academic-periods/{id}/grades` | Promedio ponderado del período |

#### Pantallas nuevas
1. **Notas del curso:** resumen con nota final, estado, promedio actual y nota necesaria para aprobar.
2. **Configuración de evaluación:** componentes, fases, porcentajes, nota mínima y escala, con indicador de que los porcentajes suman 100 %.
3. **Detalle de componente:** sus notas individuales.
4. **Agregar nota individual:** elegir entre "desde una actividad" (lista de actividades del curso sin nota vinculada) o "nota nueva".
5. **Sugerencia al completar una actividad:** diálogo opcional para registrar su nota.
6. **Promedio del período:** cursos con nota final, créditos y promedio ponderado.

#### Criterios de aceptación
- **CA-NOT-01:** Dado un curso con dos fases al 50 % cada una, examen 40 % y permanente 60 %, cuando se registran todas las notas, la nota final coincide con el cálculo ponderado esperado.
- **CA-NOT-02:** Cuando el usuario cambia el porcentaje de una fase, la nota final se recalcula sin perder las notas ingresadas.
- **CA-NOT-03:** Cuando el usuario cambia la nota mínima aprobatoria, el estado del curso (`APROBADO` / `DESAPROBADO`) se actualiza según el nuevo valor.
- **CA-NOT-04:** Dado un componente compuesto por tres tareas vinculadas a actividades, cuando el usuario ingresa el puntaje de cada una, la nota del componente es su promedio ponderado.
- **CA-NOT-05:** Cuando el usuario crea una nota individual sin actividad, esta cuenta en su componente igual que las vinculadas.
- **CA-NOT-06:** Si los porcentajes de un nivel no suman 100 %, el sistema muestra una advertencia y marca la configuración como incompleta.
- **CA-NOT-07:** Dado un curso con notas parciales registradas, el sistema indica qué nota se necesita en lo restante para alcanzar la nota mínima, o avisa si ya es inalcanzable.
- **CA-NOT-08:** Dado un curso sin fases con práctica 20 %, laboratorio 20 %, trabajo 20 % y examen final 40 %, la nota final se calcula correctamente.
- **CA-NOT-09:** Al eliminar una actividad vinculada a una nota, la nota se conserva desvinculada tras la confirmación del usuario.
- **CA-NOT-10:** Dado dos cursos con créditos distintos y nota final, el promedio ponderado del período coincide con la fórmula.

#### Interacción con períodos y programas
- Cada curso conserva su configuración y sus notas dentro de su período, por lo que el historial de notas de períodos anteriores se mantiene intacto.
- Al copiar cursos a un nuevo período (PER-10), se puede copiar también la estructura de evaluación, sin las notas.
- El promedio ponderado acumulado por programa queda como extensión posterior (NOT-23).

#### Migración desde el MVP
No requiere transformar datos existentes: la configuración de evaluación se crea al abrir por primera vez las notas de un curso, con los valores por defecto de la regla 10. Las actividades existentes quedan disponibles para vincularse.

---

### 7.5 Enlaces en actividades (`ENL`) · R3

**Objetivo:** que el usuario guarde en cada actividad los enlaces a sus materiales (Drive, OneDrive, Notion, Classroom, videos, etc.), sin los costos ni los riesgos de almacenar archivos.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| ENL-01 | Agregar uno o varios enlaces a una actividad, con título opcional | M |
| ENL-02 | Abrir el enlace en el navegador o en la aplicación correspondiente | M |
| ENL-03 | Editar y eliminar enlaces | M |
| ENL-04 | Mostrar un icono según el servicio del enlace (Drive, Docs, Notion, OneDrive, YouTube, otro) | S |
| ENL-05 | Indicador de cantidad de enlaces en las tarjetas de agenda y calendario | S |
| ENL-06 | Reordenar los enlaces de una actividad | C |

#### Reglas de negocio
1. Solo se aceptan enlaces `http` y `https`; se rechazan otros esquemas (por ejemplo `javascript:`).
2. Los enlaces se abren con `rel="noopener noreferrer"` en la web y fuera de la aplicación en el móvil.
3. El servidor **no** visita ni valida el contenido de los enlaces, para evitar riesgos de acceso a recursos internos (SSRF).
4. Límite por defecto de 20 enlaces por actividad (configurable).
5. Los enlaces se conservan al completar la actividad, moverla de período o archivar su curso.
6. Al eliminar una actividad se eliminan sus enlaces.

#### Modelo de datos
**`activity_links`**: activity_id, url, title, position. Índice `activity_links (activity_id)`.
Las respuestas de actividad incluyen `linkCount`; la tabla `activities` no se modifica.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/activities/{id}/links` | Listar enlaces |
| POST | `/activities/{id}/links` | Agregar enlace |
| PATCH | `/links/{id}` | Editar |
| DELETE | `/links/{id}` | Eliminar |

#### Criterios de aceptación
- **CA-ENL-01:** Cuando el usuario agrega un enlace de Drive a una actividad, aparece en el detalle con su icono y se abre al tocarlo.
- **CA-ENL-02:** Un enlace con esquema `javascript:` es rechazado.
- **CA-ENL-03:** Al eliminar una actividad, sus enlaces dejan de ser accesibles.

#### Fuera de alcance de esta épica
Vista previa automática del contenido, verificación de enlaces rotos y subida de archivos (7.12).

#### Migración desde el MVP
No requiere migración de datos.

---

### 7.6 Subtareas (`SUB`) · R4

**Objetivo:** que el usuario divida una actividad en pasos pequeños (checklist) y vea su avance, con mucho menos esfuerzo que un proyecto.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| SUB-01 | Agregar subtareas (título) a una actividad | M |
| SUB-02 | Marcar y desmarcar subtareas como hechas | M |
| SUB-03 | Mostrar el avance de la actividad (por ejemplo, 2 de 5) en las tarjetas y en el detalle | S |
| SUB-04 | Reordenar, editar y eliminar subtareas | S |
| SUB-05 | Al completar una actividad con subtareas pendientes, ofrecer completarlas también | S |
| SUB-06 | Convertir una subtarea en una actividad independiente | C |

#### Reglas de negocio
1. Una subtarea pertenece a una sola actividad y no tiene fecha propia; no aparece sola en el calendario.
2. Solo hay un nivel: las subtareas no tienen subtareas.
3. Completar todas las subtareas **no** completa la actividad automáticamente; solo lo sugiere.
4. Una actividad puede completarse con subtareas pendientes, previa confirmación.
5. Reabrir una actividad no modifica el estado de sus subtareas.
6. Al eliminar una actividad se eliminan sus subtareas.

#### Modelo de datos
**`subtasks`**: activity_id, title, completed, completed_at, position. Índice `subtasks (activity_id, position)`.
Las respuestas de actividad incluyen `subtaskCount` y `subtaskDoneCount`.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/activities/{id}/subtasks` | Listar subtareas |
| POST | `/activities/{id}/subtasks` | Crear |
| PATCH | `/subtasks/{id}` | Editar o marcar |
| DELETE | `/subtasks/{id}` | Eliminar |
| POST | `/subtasks/{id}/promote` | Convertir en actividad |

#### Criterios de aceptación
- **CA-SUB-01:** Dado una actividad con 5 subtareas y 2 hechas, la tarjeta muestra "2 de 5".
- **CA-SUB-02:** Al completar una actividad con subtareas pendientes, el sistema pide confirmación y ofrece completarlas.
- **CA-SUB-03:** Al convertir una subtarea en actividad, esta se crea con su título y la subtarea original desaparece.

#### Migración desde el MVP
No requiere migración de datos.

---

### 7.7 Gestión de proyectos (`PRY`) · R4 (académicos) y R6 (personales y laborales)

**Objetivo:** que el usuario organice trabajos de mayor alcance que una sola actividad, dividiéndolos en tareas (y, desde R6, en hitos), con seguimiento de progreso, sin importar si son personales, académicos o laborales.

> **Alcance por release:** **R4** incluye proyectos **académicos** con tareas, progreso y filtros. **R6**, solo si hay demanda validada, agrega proyectos **personales y laborales**, hitos, tablero Kanban, notas del proyecto y duplicado como plantilla. Para listas de pasos pequeñas conviene usar subtareas (7.6) en lugar de un proyecto.

> **Diferencia con el MVP:** en el MVP, una actividad de tipo `PROYECTO` representa una **entrega puntual** (por ejemplo, "entregar proyecto final"). Un **proyecto** de esta épica es un **contenedor** que agrupa varias tareas, hitos y fechas.

#### Tipos de proyecto
| Tipo | Descripción | Vínculos |
|---|---|---|
| `ACADEMICO` (R4) | Trabajo grupal o individual de un curso, tesis, investigación | Curso opcional (y por tanto período y programa) |
| `PERSONAL` (R6) | Proyectos propios: viajes, aprendizaje, metas, mudanzas, etc. | Ninguno; es independiente de períodos y programas |
| `LABORAL` (R6) | Trabajo, prácticas, proyectos freelance | Organización o cliente opcional; independiente de períodos y programas |

Las **tareas de un proyecto son actividades** de la agenda, con un `project_id` opcional. Por eso aparecen en el calendario, se marcan como completadas y se muestran como atrasadas igual que cualquier otra actividad.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad | Rel. |
|---|---|---|---|
| PRY-01 | Crear un proyecto con nombre, descripción, tipo (`ACADEMICO` en R4; `PERSONAL` y `LABORAL` en R6), prioridad, color, fecha de inicio y fecha objetivo | M | R4 |
| PRY-02 | Listar, editar y eliminar proyectos propios | M | R4 |
| PRY-03 | Estados del proyecto: `PLANIFICADO`, `EN_CURSO`, `PAUSADO`, `COMPLETADO`, `CANCELADO` | M | R4 |
| PRY-04 | Vincular un proyecto académico a un curso (opcional) | M | R4 |
| PRY-05 | Indicar organización o cliente en un proyecto laboral (opcional) | S | R6 |
| PRY-06 | Agregar tareas a un proyecto, ya sea **creando una nueva** dentro del proyecto o **vinculando una actividad existente** | M | R4 |
| PRY-07 | Las tareas del proyecto aparecen en la agenda y el calendario y se comportan como cualquier actividad (completar, reabrir, atrasada) | M | R4 |
| PRY-08 | Definir **hitos** del proyecto con título y fecha | S | R6 |
| PRY-09 | Agrupar tareas por hito | S | R6 |
| PRY-10 | Mostrar el **progreso** del proyecto (tareas completadas sobre el total) | M | R4 |
| PRY-11 | Pantalla de detalle del proyecto con resumen, tareas, hitos y progreso | M | R4 |
| PRY-12 | Vista de tablero (Kanban) con columnas Por hacer, En progreso y Completado | S | R6 |
| PRY-13 | Filtrar la agenda y el calendario por contexto (académico, personal, laboral) y por proyecto | M | R4 |
| PRY-14 | Lista de proyectos con filtros por tipo, estado y curso | M | R4 |
| PRY-15 | Archivar un proyecto conservando todas sus tareas e historial | S | R4 |
| PRY-16 | Al completar un proyecto con tareas pendientes, pedir confirmación (completarlas, dejarlas pendientes o desvincularlas) | S | R4 |
| PRY-17 | Agregar notas de texto y enlaces de referencia al proyecto | C | R6 |
| PRY-18 | Duplicar un proyecto como plantilla (estructura y tareas sin completar) | C | R6 |
| PRY-19 | Al finalizar un período, aplicar la estrategia de pendientes (PER-07) también a las tareas de proyectos académicos de ese período | S | R4 |
| PRY-20 | Asistente opcional para convertir una actividad de tipo `PROYECTO` existente en un proyecto con tareas | C | R4 |

#### Reglas de negocio
1. Todo proyecto pertenece a un único usuario y tiene un tipo definido.
2. Una actividad pertenece como máximo a un proyecto y puede moverse de uno a otro.
3. Las tareas de proyectos **personales y laborales** no pertenecen a un período ni a un programa: siguen visibles aunque cambie el período activo.
4. Las tareas de un proyecto **académico** con curso asignado heredan ese curso por defecto y, por tanto, su período y programa.
5. El **progreso** se calcula (no se almacena): `tareas completadas / total de tareas`; con cero tareas el progreso es 0 %.
6. Un proyecto está **atrasado** si su estado no es `COMPLETADO` ni `CANCELADO` y su fecha objetivo ya pasó (estado calculado).
7. Al marcar un proyecto como `COMPLETADO` se guarda `completed_at`; al reabrirlo vuelve a `null`.
8. Al eliminar un proyecto con tareas, el usuario elige entre eliminar las tareas o desvincularlas (quedan como actividades sueltas).
9. Archivar un proyecto no modifica ni elimina sus tareas; dejan de mostrarse en la agenda por defecto salvo que el usuario lo indique.
10. Cambiar el tipo de un proyecto de `ACADEMICO` a otro quita su vínculo con el curso; el sistema advierte antes de aplicarlo.
11. Las tareas de un proyecto académico pueden vincularse a notas del curso (7.4) exactamente igual que cualquier actividad.
12. La fecha de un hito fuera del rango del proyecto genera una advertencia, no un bloqueo.
13. El estado `EN_PROGRESO` de una tarea (R6) solo se usa en la vista de tablero; para la agenda y el progreso cuenta como pendiente.

#### Modelo de datos
**`projects`**: user_id, course_id (nullable, solo `ACADEMICO`), name, description, type (`PERSONAL` | `ACADEMICO` | `LABORAL`), status, priority, color, organization (nullable, solo `LABORAL`), start_date, target_date, completed_at, archived, notes.

**`project_milestones`**: project_id, title, due_date, completed, completed_at, position.

**Cambios en tablas existentes:**
- `activities`: se agregan `project_id` (FK → projects, nullable) y `milestone_id` (FK → project_milestones, nullable).
- `activities.status`: se agrega el valor `EN_PROGRESO` (R6, con el tablero).
- `activities.period_id` (7.2) pasa a ser nullable para las actividades de proyectos personales y laborales (R6).
- `project_milestones` y `activities.milestone_id` se crean en R6, junto con los hitos.

**Índices recomendados:** `projects (user_id, status)`, `projects (user_id, type)`, `projects (course_id)`, `activities (project_id)`, `project_milestones (project_id, due_date)`.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/projects` | Listar (filtros `type`, `status`, `course_id`, `archived`) |
| POST | `/projects` | Crear |
| GET | `/projects/{id}` | Detalle con progreso calculado |
| PATCH | `/projects/{id}` | Editar / archivar / cambiar estado |
| DELETE | `/projects/{id}` | Eliminar (`tasksStrategy`: `DELETE` o `DETACH`) |
| POST | `/projects/{id}/complete` | Completar (`pendingStrategy`: `COMPLETE`, `KEEP`, `DETACH`) |
| POST | `/projects/{id}/reopen` | Reabrir |
| POST | `/projects/{id}/duplicate` | Duplicar como plantilla (R6) |
| GET | `/projects/{id}/milestones` | Listar hitos (R6) |
| POST | `/projects/{id}/milestones` | Crear hito (R6) |
| PATCH | `/milestones/{id}` | Editar o completar hito (R6) |
| DELETE | `/milestones/{id}` | Eliminar hito (R6) |
| GET | `/projects/{id}/board` | Tareas agrupadas para la vista de tablero (R6) |

**Cambios en la API de actividades:** `POST` y `PATCH /activities` aceptan `projectId` y `milestoneId`; `GET /activities` agrega los filtros `project_id` y `context` (`ACADEMICO`, `PERSONAL`, `LABORAL`, `SIN_CLASIFICAR`). El contexto se deriva: si la actividad está en un proyecto, es el tipo del proyecto; si no, es `ACADEMICO` cuando tiene curso y `SIN_CLASIFICAR` en los demás casos.

#### Pantallas nuevas
1. **Lista de proyectos:** tarjetas con progreso, estado, fecha objetivo y tipo, con filtros.
2. **Crear / editar proyecto.**
3. **Detalle del proyecto:** pestañas de resumen, tareas, hitos y tablero.
4. **Tablero (R6):** columnas Por hacer, En progreso y Completado, con arrastrar y soltar en web.
5. **Selector de contexto (R6)** en la agenda y el calendario (Todo, Académico, Personal, Laboral) y filtro por proyecto.
6. **Completar proyecto:** resumen de tareas pendientes y opciones.

#### Criterios de aceptación
- **CA-PRY-01** (R6): Dado un proyecto laboral con una tarea con fecha de entrega, la tarea aparece en la agenda y en el calendario; al completarla, el progreso del proyecto se actualiza.
- **CA-PRY-02:** Dado un proyecto con 4 tareas y 2 completadas, el progreso mostrado es 50 %.
- **CA-PRY-03** (R6): Cuando el usuario cambia de período activo, los proyectos personales y laborales y sus tareas siguen visibles sin cambios.
- **CA-PRY-04:** Un proyecto académico vinculado a un curso muestra el curso y sus tareas heredan ese curso; al finalizar el período se ofrece la estrategia de pendientes.
- **CA-PRY-05** (R6): Al filtrar la agenda por contexto "Personal", solo aparecen tareas de proyectos personales.
- **CA-PRY-06:** Al eliminar un proyecto con tareas, el sistema pide elegir entre eliminarlas o desvincularlas, y aplica la opción sin afectar a otras actividades.
- **CA-PRY-07** (R6): Al mover una tarea a "En progreso" en el tablero, sigue contando como pendiente en la agenda y en el progreso.
- **CA-PRY-08:** Una tarea de un proyecto académico vinculada a una nota del curso sigue calculando la nota igual que antes de pertenecer al proyecto.

#### Interacción con otros módulos
- **Períodos y programas:** solo los proyectos académicos con curso dependen de la jerarquía académica; los personales y laborales son transversales al usuario.
- **Notas:** una tarea de proyecto académico puede ser fuente de una nota individual del curso (7.4) sin cambios adicionales.
- **Agenda y calendario:** son la misma vista que en el MVP; los proyectos solo aportan filtros y agrupación.

#### Fuera de alcance de esta épica
Proyectos colaborativos con varios usuarios (cubiertos en la épica 7.13 `GRP`), diagramas de Gantt, dependencias entre tareas, registro de tiempo y presupuestos.

#### Migración desde el MVP
No requiere transformar datos: las actividades existentes quedan sin proyecto. Las de tipo `PROYECTO` pueden convertirse opcionalmente en proyectos mediante el asistente de PRY-20.

---

### 7.8 Programas académicos (`PRG`) · R4

**Objetivo:** que un mismo usuario pueda gestionar más de un programa académico (por ejemplo, una segunda carrera, una maestría, un instituto o un diplomado), cada uno con sus propios períodos, cursos y actividades.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| PRG-01 | Crear un programa con nombre, tipo (`UNIVERSIDAD`, `INSTITUTO`, `MAESTRIA`, `DOCTORADO`, `OTRO`), institución, fecha de inicio y color | M |
| PRG-02 | Listar, editar y eliminar programas propios | M |
| PRG-03 | Existe un **programa activo**; el usuario puede cambiarlo desde un selector | M |
| PRG-04 | Cada período pertenece a un único programa | M |
| PRG-05 | Archivar o marcar como finalizado un programa, conservando todo su historial | S |
| PRG-06 | Vista global opcional que combine las actividades pendientes de todos los programas | S |
| PRG-07 | Filtro por programa en agenda y calendario | S |

#### Reglas de negocio
1. Un usuario puede tener varios programas, pero solo uno activo en la vista principal.
2. Cada programa tiene su propio período activo.
3. Los datos de un programa finalizado o archivado se conservan y siguen siendo consultables.
4. El nombre del programa es único por usuario.

#### Modelo de datos
**`programs`**: user_id, name, program_type, institution, start_date, status (`ACTIVO` | `FINALIZADO` | `ARCHIVADO`), is_current, color.

**Cambios en tablas existentes:**
- `academic_periods`: se agrega `program_id` (FK → programs); la unicidad del nombre y del período activo pasa a ser por programa.
- `courses` y `activities` heredan el programa a través del período (no necesitan columna propia).

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/programs` | Listar programas |
| GET | `/programs/current` | Programa activo |
| POST | `/programs` | Crear |
| PATCH | `/programs/{id}` | Editar / archivar / finalizar |
| POST | `/programs/{id}/activate` | Establecer como activo |
| DELETE | `/programs/{id}` | Eliminar con confirmación |

Nuevo filtro `program_id` en `GET /academic-periods`, `GET /courses` y `GET /activities` (`current` para el programa activo; sin el parámetro no se filtra, igual que con `period_id`).

#### Criterios de aceptación
- **CA-PRG-01:** Dado un usuario con el programa A, cuando crea el programa B, los datos de A permanecen intactos y al cambiar de programa la agenda muestra solo los datos del seleccionado.
- **CA-PRG-02:** Cada programa mantiene su propio período activo de forma independiente.

#### Migración desde R2
Se crea un **programa por defecto** para cada usuario existente (por ejemplo, "Mi programa"), con el tipo deducido de su `education_level` si lo indicó, y se asignan a él todos sus períodos existentes. Los clientes antiguos que no envíen `program_id` seguirán funcionando, porque el backend asignará el programa activo por defecto.

---

### 7.9 Adaptación por nivel de educación superior (`NIV`) · R5

**Objetivo:** que la aplicación sirva por igual a estudiantes de universidad, instituto, maestría, doctorado y otros estudios posteriores al colegio, adaptando vocabulario, valores por defecto y plantillas, **sin cambiar la lógica de negocio**. El alcance de público está definido en las secciones 1.2 y 1.4.

#### Perfil típico por nivel
| Nivel | Período habitual | Estructura de notas típica | Énfasis |
|---|---|---|---|
| `UNIVERSIDAD` | Semestre o ciclo | Fases con examen y permanente | Cursos, exámenes y tareas |
| `INSTITUTO` | Ciclo o módulo | Unidades o módulos, con prácticas | Prácticas y trabajos |
| `MAESTRIA` | Trimestre, módulo o semestre | Pocas notas por curso, trabajos finales | Proyectos y entregables |
| `DOCTORADO` | Anual o semestral | Pocos cursos; avances con asesor | Proyectos largos (tesis, publicaciones) e hitos |
| `OTRO` | Personalizado | Configurable | Según el caso |

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| NIV-01 | Usar el tipo de programa (PRG-01) y el nivel educativo del perfil, ya disponible desde AUT-05, para adaptar etiquetas, valores por defecto y plantillas | M |
| NIV-02 | Mostrar cada período con la etiqueta de su tipo (semestre, ciclo, módulo, etc.) en toda la interfaz | S |
| NIV-03 | Adaptar las etiquetas de la interfaz al nivel (por ejemplo "curso", "asignatura" o "módulo"), con posibilidad de ajustarlas | S |
| NIV-04 | Ofrecer plantillas de evaluación por nivel (componentes, fases opcionales, pesos, escala y nota mínima), editables, para partir sin configuración manual (la plantilla base de 7.4 ya existe desde R3) | S |
| NIV-05 | Ofrecer escalas de notas predefinidas (0–20, 0–10, 0–100, 0–4.0) además de la escala personalizada (NOT-07) | S |
| NIV-06 | Crear tipos de actividad personalizados además de los base (por ejemplo "Avance de tesis", "Reunión con asesor", "Publicación", "Laboratorio") | S |
| NIV-07 | Plantilla de proyecto académico de larga duración (tesis o investigación) con hitos sugeridos, editables | C |
| NIV-08 | Mantener programas de distintos niveles al mismo tiempo (por ejemplo, un instituto y una maestría) usando la gestión de programas (7.8) | S |

#### Reglas de negocio
1. El nivel educativo solo cambia **etiquetas, valores por defecto y plantillas**; no restringe ni habilita funcionalidades.
2. Cambiar el nivel o el tipo de programa no modifica datos ya registrados.
3. Las plantillas de evaluación son **sugerencias editables**; el usuario siempre puede ajustar fases, pesos, escala y nota mínima (7.4).
4. Los tipos de actividad personalizados pertenecen al usuario; los tipos base siguen existiendo y no se pueden eliminar.
5. Las escalas cualitativas por letras no se soportan; las notas son numéricas.
6. La edad mínima se exige desde el registro en el MVP (AUT-08); esta épica no la modifica.

#### Modelo de datos
- `users.education_level` (ya presente desde el MVP), `programs.program_type` (7.8) y `academic_periods.period_type` (7.2).
- **`activity_types`** (tipos personalizados): user_id, name, color, icon. `activities` agrega `custom_type_id` (FK nullable); el campo `type` base se mantiene para compatibilidad.
- **`evaluation_templates`**: user_id (nullable para las del sistema), level, name, structure (JSONB con fases, componentes, pesos, escala y nota mínima), is_system.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/evaluation-templates` | Listar plantillas (filtro `level`) |
| POST | `/courses/{id}/grading/apply-template` | Aplicar una plantilla a un curso |
| GET | `/activity-types` | Listar tipos de actividad (base y personalizados) |
| POST | `/activity-types` | Crear tipo personalizado |
| PATCH | `/activity-types/{id}` | Editar |
| DELETE | `/activity-types/{id}` | Eliminar (las actividades pasan a `OTRO`, previa confirmación) |

#### Criterios de aceptación
- **CA-NIV-01:** Dado un usuario con nivel `MAESTRIA`, la interfaz muestra las etiquetas y plantillas de ese nivel, y puede cambiarlas manualmente.
- **CA-NIV-02:** Cuando el usuario crea un período de tipo `MODULO`, la interfaz lo muestra como "módulo" en todas las pantallas.
- **CA-NIV-03:** Cuando el usuario aplica una plantilla de evaluación a un curso, la estructura (fases, pesos, escala y nota mínima) se carga y es totalmente editable.
- **CA-NIV-04:** Cuando el usuario crea el tipo "Avance de tesis" y lo asigna a una actividad, esta aparece con ese tipo en la agenda y puede filtrarse por él.
- **CA-NIV-05:** Al cambiar el nivel educativo, ningún curso, actividad ni nota existente se modifica.
- **CA-NIV-06:** Un usuario puede tener a la vez un programa de nivel `INSTITUTO` y otro de nivel `MAESTRIA`, cada uno con su propio historial.

#### Migración desde el MVP
No requiere transformar datos. Los usuarios sin `education_level` lo indican una sola vez, cuando se les pregunta al abrir la aplicación tras la actualización.

---

### 7.10 Notificaciones push remotas (`PSH`) · R2 (adelantado desde R5)

**Objetivo:** que los recordatorios lleguen aunque la actividad se haya creado o modificado en otro dispositivo (móvil y Web Push en segundo plano), resolviendo la limitación de los avisos locales del MVP (`REC-01`, `REC-04`). Se **adelanta de R5 a R2** (aprovechando que la IA pasa a evolución futura) para maximizar la retención temprana.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| PSH-01 | Registrar los dispositivos del usuario (token de push) y retirarlos al cerrar sesión o eliminar la cuenta | M |
| PSH-02 | Enviar los recordatorios de actividades desde el servidor, usando la anticipación configurada (REC-02) | M |
| PSH-03 | Programar el aviso en el servidor al crear o modificar una actividad desde cualquier dispositivo | M |
| PSH-04 | Aviso diario con el resumen de hoy y atrasadas, a una hora configurable | S |
| PSH-05 | Preferencias de notificación: activar por tipo de aviso, horario de silencio y ocultar el detalle en pantalla bloqueada | S |
| PSH-06 | Notificaciones push en la web (Web Push) | C |
| PSH-07 | Recordatorios por correo electrónico | C |

#### Reglas de negocio
1. El servidor usa `remind_before_minutes` y `default_reminder_minutes`, ya existentes desde el MVP.
2. Cada recordatorio se envía una sola vez; el servidor registra los envíos para evitar duplicados.
3. Las notificaciones locales (REC-01) quedan como respaldo sin conexión; si el dispositivo recibe el push, se descarta el aviso local equivalente.
4. No se envían recordatorios de actividades completadas o eliminadas, y se respetan las horas de silencio.
5. Los tokens inválidos se eliminan automáticamente.

#### Modelo de datos
**`devices`**: user_id, platform (`ANDROID` | `IOS` | `WEB`), push_token, last_seen_at, active.
**`notification_preferences`**: user_id, reminders_enabled, daily_summary_enabled, daily_summary_time, quiet_hours_start, quiet_hours_end, show_details.
**`notification_log`**: user_id, activity_id, kind, scheduled_for, sent_at, status.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/devices` | Registrar dispositivo |
| DELETE | `/devices/{id}` | Retirar dispositivo |
| GET | `/users/me/notification-preferences` | Consultar preferencias |
| PATCH | `/users/me/notification-preferences` | Actualizar preferencias |

#### Criterios de aceptación
- **CA-PSH-01:** Dado una actividad creada en la web con recordatorio de 1 día antes, el móvil recibe la notificación sin haberse abierto la aplicación.
- **CA-PSH-02:** Si la actividad se completa antes del aviso, no se envía.
- **CA-PSH-03:** Si el usuario cierra sesión en un dispositivo, este deja de recibir avisos.

#### Migración desde el MVP
No requiere migración de datos: los campos de recordatorio ya existen.

---

### 7.11 Modo offline y sincronización (`OFF`) · R5

> Épica **a detallar** antes de iniciar R5. Se registra aquí porque condiciona decisiones del MVP (sección 8).

**Objetivo:** que el usuario pueda consultar y modificar su agenda sin conexión y que los cambios se sincronicen al recuperarla.

| ID | Requerimiento | Prioridad |
|---|---|---|
| OFF-01 | Ampliar la caché de solo lectura del MVP (VIS-11) a toda la información del usuario (calendario, cursos, períodos, notas), móvil primero | M |
| OFF-02 | Crear, editar, completar y eliminar actividades sin conexión | M |
| OFF-03 | Sincronizar automáticamente los cambios al recuperar la conexión | M |
| OFF-04 | Indicador de estado de sincronización y de cambios pendientes | S |
| OFF-05 | Resolución de conflictos: gana la última modificación, con aviso al usuario cuando se sobrescribe un cambio | S |
| OFF-06 | Los adjuntos elegidos sin conexión se suben al recuperarla | C |

**Ideas de diseño (a validar):**
- Cola de operaciones en el cliente, con identificadores UUID generados allí y operaciones idempotentes en el servidor.
- Sincronización incremental por `updated_at`, y borrado lógico (`deleted_at`) enviado como marca de borrado.
- Los recordatorios locales (REC-01) ya funcionan sin conexión.

---

### 7.12 Archivos adjuntos en actividades (`ADJ`) · R6 (según demanda)

> **Se construye solo si hay demanda validada.** Mientras tanto, los enlaces a Drive, OneDrive o Notion (7.5) cubren la mayoría de los casos con mucho menos costo y riesgo. Los enlaces siguen existiendo cuando se agreguen archivos.

**Objetivo:** que el usuario pueda subir archivos de cualquier tipo a **cualquier actividad** (tarea, examen, proyecto, exposición, otro, o tarea de un proyecto) para tener todo el material de la actividad en un solo lugar: enunciados, apuntes, fotos de pizarra, entregables, presentaciones, audios, etc.

#### Alcance
- Aplica a **todas** las actividades, sin importar su tipo, estado o si pertenece a un proyecto.
- Se aceptan **archivos de cualquier tipo** (documentos, imágenes, audio, video, comprimidos, código, hojas de cálculo, etc.).
- Una actividad puede tener varios archivos.
- Es una función en web y móvil.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| ADJ-01 | Subir uno o varios archivos de cualquier tipo a una actividad, al crearla o al editarla | M |
| ADJ-02 | Listar los archivos de una actividad con nombre, tipo, tamaño y fecha de subida | M |
| ADJ-03 | Descargar un archivo adjunto | M |
| ADJ-04 | Eliminar un archivo adjunto, previa confirmación | M |
| ADJ-05 | Mostrar el progreso de subida, y permitir cancelarla y reintentarla si falla | M |
| ADJ-06 | Web: seleccionar archivos o arrastrarlos y soltarlos sobre la actividad | M |
| ADJ-07 | Móvil: adjuntar desde el explorador de archivos, la galería o la cámara | M |
| ADJ-08 | Vista previa en la aplicación de imágenes y PDF; el resto de tipos se descarga | S |
| ADJ-09 | Indicador de cantidad de adjuntos en las tarjetas de la agenda y en el calendario | S |
| ADJ-10 | Renombrar un archivo adjunto | C |
| ADJ-11 | Informar al usuario cuando un archivo supera el tamaño máximo, o cuando la cuota de almacenamiento está agotada, indicando el motivo | M |
| ADJ-12 | Consultar el almacenamiento usado y disponible por usuario | S |
| ADJ-13 | Descargar todos los adjuntos de una actividad en un archivo comprimido (ZIP) | C |
| ADJ-14 | Móvil: recibir archivos desde el menú de compartir del sistema y asignarlos a una actividad | C |
| ADJ-15 | Al eliminar una actividad, eliminar sus adjuntos, advirtiendo cuántos archivos se borrarán | S |

#### Reglas de negocio
1. Cada archivo adjunto pertenece a una sola actividad y a un solo usuario; solo su dueño puede verlo, descargarlo o eliminarlo.
2. Se acepta cualquier tipo de archivo. Los archivos **nunca se ejecutan** en el servidor ni en la aplicación; el contenido siempre se descarga o se visualiza como dato.
3. Límites por defecto (configurables): **25 MB por archivo**, **20 archivos por actividad** y **1 GB de cuota por usuario**.
4. Los archivos de una actividad completada, atrasada o archivada se conservan, y se pueden agregar o eliminar adjuntos aunque la actividad esté completada.
5. Mover una actividad entre proyectos, cursos o períodos no afecta a sus adjuntos.
6. Al eliminar una actividad se eliminan sus adjuntos; la eliminación física del almacenamiento puede ser diferida, pero el archivo deja de ser accesible de inmediato.
7. Al duplicar un proyecto como plantilla (PRY-18) los adjuntos **no** se copian, salvo que el usuario lo indique.
8. Al finalizar un período o archivar un curso o proyecto, los adjuntos se conservan intactos.
9. Se permiten archivos duplicados (mismo nombre o mismo contenido) en una misma actividad.
10. Una subida que no se confirma en 24 horas se descarta y se limpia automáticamente.
11. Eliminar la cuenta (PRV-01) elimina también todos los archivos del usuario del almacenamiento; la exportación de datos (PRV-02) incluye los metadatos de los adjuntos y, opcionalmente, los archivos.

#### Requerimientos de seguridad y almacenamiento
| ID | Requerimiento |
|---|---|
| ADJ-S01 | Los archivos se guardan en un almacenamiento de objetos **privado** (**Cloudinary** como proveedor inicial previsto, encapsulado tras un puerto de almacenamiento compatible también con S3/R2/MinIO); la base de datos solo guarda los metadatos |
| ADJ-S02 | Ningún archivo es accesible por una URL pública permanente; el acceso se hace mediante URLs prefirmadas de corta duración (5 a 15 minutos) generadas tras validar la propiedad |
| ADJ-S03 | La clave de almacenamiento es un identificador aleatorio (UUID) y nunca el nombre original, para evitar colisiones y manipulaciones de ruta |
| ADJ-S04 | El nombre original se sanea al guardarse y se devuelve sin permitir caracteres de ruta |
| ADJ-S05 | Los archivos se sirven con `Content-Disposition: attachment` y la cabecera `X-Content-Type-Options: nosniff`; solo imágenes y PDF se muestran en línea |
| ADJ-S06 | El tipo de archivo se valida contra su contenido y no solo contra la extensión declarada para decidir si es seguro mostrarlo en línea |
| ADJ-S07 | Verificación de integridad con suma de comprobación (SHA-256) al confirmar la subida |
| ADJ-S08 | Análisis antivirus opcional (por ejemplo, ClamAV) de los archivos subidos, marcando el estado `INFECTADO` y bloqueando su descarga |
| ADJ-S09 | Los respaldos del almacenamiento deben incluir versionado o replicación |
| ADJ-S10 | La API valida el tamaño máximo y la cuota antes de emitir la URL de subida |
| ADJ-S11 | El bucket tiene CORS restringido a los orígenes de la web y cifrado en reposo habilitado |

#### Modelo de datos
**`attachments`**: user_id, activity_id (FK → activities), original_name, content_type, size_bytes, storage_key, checksum_sha256, status (`PENDIENTE` | `SUBIDO` | `INFECTADO` | `ELIMINADO`), uploaded_at.

**Notas sobre el modelo:**
- La tabla `activities` no se modifica; el conteo de adjuntos se calcula (`attachmentCount`).
- El estado `PENDIENTE` representa una subida iniciada pero no confirmada.
- **Índices recomendados:** `attachments (activity_id)`, `attachments (user_id)` y `attachments (status, created_at)` para la limpieza de pendientes.
- La cuota usada se calcula con la suma de `size_bytes` de los adjuntos `SUBIDO` del usuario.

#### Flujo de subida (URLs prefirmadas)
```
1. Cliente  → POST /activities/{id}/attachments   (nombre, tipo, tamaño)
2. Backend  → valida propiedad, tamaño y cuota; crea registro PENDIENTE
              y responde con la URL de subida prefirmada
3. Cliente  → PUT directo al almacenamiento (con progreso)
4. Cliente  → POST /attachments/{id}/confirm
5. Backend  → verifica el objeto, guarda checksum y marca SUBIDO
```
La subida directa evita que los archivos pasen por el servidor Spring Boot. Como alternativa más simple para una primera versión, se puede subir por `multipart/form-data` a través del backend y migrar después a URLs prefirmadas.

#### API
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/activities/{id}/attachments` | Iniciar subida; devuelve `attachmentId` y URL prefirmada |
| POST | `/attachments/{id}/confirm` | Confirmar subida completada |
| GET | `/activities/{id}/attachments` | Listar adjuntos de la actividad |
| GET | `/attachments/{id}/url` | URL temporal de descarga o vista previa (`disposition=attachment` o `inline`) |
| PATCH | `/attachments/{id}` | Renombrar |
| DELETE | `/attachments/{id}` | Eliminar |
| GET | `/activities/{id}/attachments/zip` | Descargar todos como ZIP |
| GET | `/users/me/storage` | Almacenamiento usado y disponible |

Las respuestas de `GET /activities` y `GET /activities/{id}` incluyen `attachmentCount`.

#### Implementación sugerida
| Capa | Tecnología |
|---|---|
| Backend | Puerto de almacenamiento hexagonal (`StoragePort`) con adaptador inicial para **Cloudinary** (acceso autenticado/privado y URLs firmadas temporales), intercambiable por S3/R2 sin tocar dominio |
| Tareas programadas | `@Scheduled` o Quartz para limpiar subidas pendientes y archivos eliminados |
| Web | Selector de archivos y arrastrar-soltar, subida con progreso (`axios` o `XMLHttpRequest`) |
| Móvil | `file_picker`, `image_picker` y `Dio` con `onSendProgress` |
| Desarrollo local | Cuenta sandbox de Cloudinary o adaptador local/MinIO en Docker Compose |

#### Pantallas y cambios de interfaz
1. **Sección "Archivos" en el detalle de la actividad:** lista, botón de adjuntar y zona de arrastrar-soltar en web.
2. **Formulario de actividad:** permite adjuntar archivos al crearla.
3. **Visor de adjuntos:** vista previa de imágenes y PDF, con descarga.
4. **Indicador de adjuntos** (icono con cantidad) en las tarjetas de agenda y calendario.
5. **Almacenamiento en ajustes:** espacio usado frente al disponible.
6. **Subida en curso:** barra de progreso con opción de cancelar y reintentar.

#### Criterios de aceptación
- **CA-ADJ-01:** Dado una actividad, cuando el usuario sube un archivo de cualquier tipo, aparece en la lista de archivos con su nombre, tipo y tamaño, y puede descargarse.
- **CA-ADJ-02:** Cuando el usuario sube un archivo que supera el tamaño máximo, el sistema rechaza la subida e indica el límite.
- **CA-ADJ-03:** Dado dos usuarios distintos, cuando uno intenta acceder al archivo adjunto de otro, la API responde `404` o `403`, y no se emite ninguna URL.
- **CA-ADJ-04:** Al eliminar una actividad con adjuntos, el sistema advierte cuántos archivos se borrarán y, tras confirmar, estos dejan de ser accesibles.
- **CA-ADJ-05:** Una actividad completada permite seguir agregando y eliminando adjuntos.
- **CA-ADJ-06:** Una subida interrumpida muestra el error y permite reintentar; si no se confirma en 24 horas, el registro pendiente se limpia.
- **CA-ADJ-07:** Un archivo HTML o ejecutable subido nunca se muestra en línea ni se ejecuta; solo se descarga.
- **CA-ADJ-08:** Al mover una actividad a otro proyecto o período, sus adjuntos permanecen asociados.

#### Fuera de alcance de esta épica
Adjuntar archivos directamente a cursos, proyectos o notas (extensión natural con la misma tabla y una relación genérica), edición de documentos en línea, versionado de archivos, comentarios sobre archivos y compartir archivos con otros usuarios.

#### Migración desde el MVP
No requiere migración de datos: es una funcionalidad nueva sobre actividades existentes, que parten sin adjuntos.

---

### 7.13 Grupos de estudio y colaboración grupal (`GRP`) · R6

> **Se construye solo si hay demanda validada en R6.** Se apoya en proyectos (`PRY`, 7.7) y notificaciones push remotas (`PSH`, 7.10) para evitar duplicar lógica de tareas, progreso o avisos.

**Objetivo:** que varios estudiantes se organicen en **grupos de estudio** para crear **actividades grupales ("para todos")** y coordinar **proyectos grupales** donde cada integrante vea qué tareas tiene asignadas y el avance del equipo, manteniendo aislados y privados sus cursos, notas y entregas personales.

#### Requerimientos funcionales
| ID | Requerimiento | Prioridad |
|---|---|---|
| GRP-01 | Crear un grupo de estudio con nombre, descripción opcional, color y vínculo opcional a un curso o período | M |
| GRP-02 | Invitar integrantes mediante enlace o código temporal (revocable y regenerable) o correo electrónico de usuarios registrados | M |
| GRP-03 | Gestionar membresía con roles básicos (`ADMIN` y `MIEMBRO`): salir del grupo, transferir administración y retirar integrantes | M |
| GRP-04 | Crear una **actividad grupal para todos** que aparece automáticamente en la agenda y el calendario de todos los integrantes, con seguimiento individual de completado | M |
| GRP-05 | Crear un **proyecto grupal** vinculado al grupo donde se registran tareas asignables a uno o varios integrantes, mostrando responsables y progreso global del equipo | M |
| GRP-06 | Visualizar actividades grupales y tareas asignadas integradas en **Hoy**, **Agenda** y **Calendario**, identificadas con la insignia del grupo y filtrables por grupo o ámbito (`PERSONAL`, `GROUP`, `ALL`) | M |
| GRP-07 | Reflejar cambios de fecha o detalle en ítems grupales para todos los integrantes y notificar mediante push (`PSH`), con permisos de edición controlados por rol/creador | S |
| GRP-08 | Mostrar un historial breve de actividad del grupo (creaciones, asignaciones y completados), sin implementar un chat completo | S |
| GRP-09 | Archivar o finalizar un grupo conservando su historial en solo lectura | S |
| GRP-10 | Mostrar un resumen de carga y avance por integrante dentro de cada proyecto grupal | C |
| GRP-11 | Registrar sesiones o reuniones de estudio grupales con horario y enlace externo de videollamada | C |

#### Reglas de negocio
1. **Aislamiento estricto por membresía activa** (extensión de `RNF-04`): solo los integrantes activos de un grupo pueden ver o modificar sus recursos; cualquier usuario ajeno recibe `404` o `403`, sin filtrar existencia ni datos.
2. **Dos modos de completado explícitos (`completion_mode`):**
   - `INDIVIDUAL` (actividad "para todos"): el estado se registra por integrante en `group_activity_member_states`; que un compañero la marque como completada no la completa para los demás.
   - `SHARED` (tarea de proyecto grupal): tiene responsable(s) en `activity_assignees` y estado compartido; al completarla se actualiza el progreso global del proyecto para todo el equipo.
3. **Invitaciones seguras:** los enlaces/códigos usan tokens aleatorios de al menos 128 bits almacenados como hash (`token_hash`), con fecha de expiración, límite de usos opcional y revocación inmediata.
4. **Privacidad entre compañeros:** pertenecer a un grupo jamás expone cursos, horarios, notas ni actividades personales de otros integrantes.
5. **Salida o eliminación de cuenta (`PRV-01`):** al salir del grupo o eliminar su cuenta se revoca de inmediato el acceso del usuario y sus tareas asignadas quedan sin asignar sin borrar el trabajo del grupo; si era el último `ADMIN`, debe transferir el rol o archivar/eliminar el grupo antes de salir.
6. **Límites anti-abuso configurables:** máximo inicial de 20 integrantes por grupo y 15 grupos activos por usuario.

#### Modelo de datos
Todas las tablas nuevas siguen `§6.3` (`id UUID PRIMARY KEY`, `created_at`, `updated_at`, `deleted_at`) y unicidad parcial sobre filas no eliminadas (`WHERE deleted_at IS NULL`):

- **`study_groups`**: `name`, `description`, `color`, `created_by_user_id`, `archived`.
- **`study_group_members`**: `group_id`, `user_id`, `role` (`ADMIN` | `MIEMBRO`), `joined_at`. Índice único parcial `(group_id, user_id) WHERE deleted_at IS NULL`.
- **`study_group_invites`**: `group_id`, `token_hash`, `created_by_user_id`, `expires_at`, `max_uses`, `uses_count`, `revoked`. Índice único parcial `(token_hash) WHERE deleted_at IS NULL AND revoked = FALSE`.
- **`activity_assignees`**: `activity_id`, `user_id`, `assigned_by_user_id`, `assigned_at`. Índice único parcial `(activity_id, user_id) WHERE deleted_at IS NULL`.
- **`group_activity_member_states`**: `activity_id`, `user_id`, `status` (`PENDIENTE` | `COMPLETADA`), `completed_at`. Índice único parcial `(activity_id, user_id) WHERE deleted_at IS NULL`.

**Cambios aditivos en tablas existentes:**
- `projects`: columna nullable `study_group_id` (UUID referencia lógica a `study_groups`, sin `@ManyToOne` entre módulos).
- `activities`: columnas opcionales `study_group_id` (nullable) y `completion_mode` (`INDIVIDUAL` | `SHARED`, default `INDIVIDUAL`).

**Índices recomendados:** `study_group_members (user_id) WHERE deleted_at IS NULL`, `study_group_invites (group_id) WHERE deleted_at IS NULL AND revoked = FALSE`, `activity_assignees (user_id) WHERE deleted_at IS NULL`, `group_activity_member_states (user_id, status) WHERE deleted_at IS NULL` y `activities (study_group_id, due_date) WHERE deleted_at IS NULL`.

#### API REST (`/api/v1`)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/study-groups` | Listar grupos del usuario (opcional `?archived=`) |
| POST | `/study-groups` | Crear grupo de estudio |
| GET | `/study-groups/{id}` | Detalle del grupo e integrantes |
| PATCH | `/study-groups/{id}` | Editar o archivar grupo (`ADMIN`) |
| DELETE | `/study-groups/{id}` | Eliminar grupo (`ADMIN`) |
| POST | `/study-groups/{id}/invites` | Generar invitación temporal por enlace/código o correo (`ADMIN`) |
| DELETE | `/study-groups/{id}/invites/{inviteId}` | Revocar invitación activa (`ADMIN`) |
| POST | `/study-groups/join` | Unirse a un grupo mediante código/token válido |
| PATCH | `/study-groups/{id}/members/{userId}` | Cambiar rol (`ADMIN` / `MIEMBRO`) |
| DELETE | `/study-groups/{id}/members/{userId}` | Salir del grupo o retirar integrante |
| GET | `/study-groups/{id}/activities` | Listar actividades grupales ("para todos") |
| POST | `/study-groups/{id}/activities` | Crear actividad grupal (`INDIVIDUAL`) |
| GET | `/study-groups/{id}/projects` | Listar proyectos grupales |
| POST | `/study-groups/{id}/projects` | Crear proyecto grupal vinculado al grupo |
| PATCH | `/activities/{id}/assignees` | Asignar o desasignar responsables en una tarea de proyecto grupal |

**Cambios backward-compatible en `GET /activities`:** nuevos filtros opcionales `study_group_id` y `scope` (`PERSONAL` | `GROUP` | `ALL`, por defecto `ALL` cuando se omite para no romper clientes existentes).

#### Pantallas nuevas
1. **Lista de grupos de estudio:** grupos activos y archivados, cantidad de integrantes y botón para crear o unirse con código.
2. **Detalle del grupo:** pestañas de actividades grupales, proyectos grupales, integrantes/invitaciones e historial breve.
3. **Proyecto grupal:** lista de tareas con responsables, asignación múltiple, resumen de avance por integrante y progreso global.
4. **Selector de ámbito en Hoy / Agenda / Calendario:** filtrar por `Todo`, `Personal` o `Grupal` (y por grupo específico).

#### Criterios de aceptación
- **CA-GRP-01:** Dado un usuario que crea un grupo e invita a dos compañeros mediante enlace temporal, cuando ambos aceptan, los tres ven el grupo y su lista de integrantes.
- **CA-GRP-02:** Cuando un integrante crea una actividad grupal "para todos", aparece en la agenda y calendario de todos; si uno la marca como completada, sigue pendiente para los demás (`INDIVIDUAL`).
- **CA-GRP-03:** Dado un proyecto grupal con 4 tareas asignadas a distintos integrantes, cuando un responsable completa su tarea, el progreso del proyecto se actualiza a 25 % para todo el equipo (`SHARED`).
- **CA-GRP-04:** Un usuario que no pertenece al grupo intenta consultar `/study-groups/{id}` o una actividad del grupo y recibe `404` o `403`.
- **CA-GRP-05:** Cuando el administrador revoca un enlace de invitación, nadie nuevo puede unirse con ese enlace; los integrantes actuales no se ven afectados.
- **CA-GRP-06:** Ningún integrante puede ver cursos, notas ni actividades personales de otro miembro del grupo.

#### Fuera de alcance de esta épica
Chat en tiempo real, videollamadas embebidas, edición colaborativa simultánea de documentos (tipo Google Docs) y roles de docente/evaluador o calificación entre pares.

#### Migración desde R1–R5
100 % aditiva: las nuevas tablas se agregan mediante migraciones Flyway independientes y las columnas `study_group_id` nacen nullable. Todas las actividades y proyectos previos permanecen como personales (`scope = PERSONAL`) sin requerir transformación de datos.

---

## 8. Decisiones del MVP que preparan la evolución

Para que agregar las épicas de la sección 7 no obligue a reescribir el sistema, el MVP debe cumplir:

| Decisión del MVP | Motivo | Épica beneficiada |
|---|---|---|
| Todas las entidades llevan `user_id` y la propiedad se valida en cada endpoint | La jerarquía nueva se inserta entre usuario y curso sin cambiar la seguridad | Todas |
| Los filtros de `GET /activities` y `GET /courses` son opcionales, extensibles y, sin el parámetro, no filtran | Agregar `period_id`, `program_id`, `project_id` y `context` no rompe a los clientes existentes | PER, PRG, PRY |
| API versionada (`/api/v1`) y campos nuevos siempre opcionales | Las apps móviles antiguas siguen funcionando tras un despliegue | Todas |
| Migraciones con Flyway | Los cambios de esquema quedan trazables y repetibles | Todas |
| El curso conserva un campo de texto `period` | Dato de partida para la migración automática a períodos | PER |
| Los clientes encapsulan los filtros de agenda en una capa propia (hook/provider) | Incorporar selectores de período, programa y contexto no obliga a reescribir pantallas | PER, PRG, PRY |
| Identificadores UUID generables en el cliente; `updated_at` y `deleted_at` en todas las tablas | Base para sincronización offline sin migrar claves | OFF |
| Los clientes guardan en caché la última respuesta de la agenda (VIS-11) | Es la base del modo offline completo y acelera la apertura | OFF |
| `activities.course_id` es opcional y la actividad es la unidad básica de trabajo | Subtareas, enlaces y tareas de proyecto reutilizan la actividad, la agenda y el completado | SUB, ENL, PRY |
| Las clases del horario se modelan como entidad propia y no como actividades | No se mezclan con pendientes, atrasadas ni completado | HOR |
| `type` y `status` de actividad bien definidos, sin almacenar notas en la actividad | Las notas se vinculan después desde una tabla aparte (`grade_items.activity_id`) | NOT |
| Los clientes tratan cualquier estado de actividad desconocido como pendiente | Se podrá agregar `EN_PROGRESO` (tablero, R6) sin romper apps antiguas | PRY |
| El tipo `PROYECTO` de la actividad se mantiene como entrega puntual | Convive con el proyecto como contenedor de tareas | PRY |
| `remind_before_minutes`, `default_reminder_minutes` y la zona horaria se guardan en el servidor desde el MVP | El servidor podrá programar los avisos sin migrar datos | PSH |
| Todo acceso a servicios de IA pasa por una interfaz propia del backend, nunca desde el cliente | Permite cambiar de proveedor, medir costo y aplicar límites y consentimiento | IMP |
| Los archivos no se guardan en la base de datos ni en `activities` | Se agrega una tabla `attachments` y un almacenamiento externo (Cloudinary tras un puerto hexagonal) sin tocar `activities` | ADJ |
| Despliegue y entorno local (Docker Compose) modulares | Sumar un adaptador de almacenamiento (Cloudinary/MinIO) o un programador de tareas no requiere rediseñar la infraestructura | ADJ, PSH |
| Las respuestas de la API son objetos extensibles | Se pueden agregar `linkCount`, `subtaskCount`, `attachmentCount` y el resumen de notas sin romper clientes antiguos | ENL, SUB, ADJ, NOT |
| Exportar datos y eliminar cuenta (PRV-01, PRV-02) recorren todas las entidades del usuario | Cada épica nueva se incorpora a ambos y la privacidad no queda incompleta | Todas |
| El enlace ICS usa un token propio de solo lectura, separado de la sesión | Se pueden sumar horario y futuras integraciones sin exponer credenciales | HOR |
| El perfil guarda `education_level` (opcional) | Permite adaptar etiquetas y plantillas sin pedir datos de nuevo | NIV |
| Todos los textos de interfaz están externalizados (RNF-18) | Cambiar "curso" por "módulo" según el nivel no obliga a tocar las pantallas | NIV |
| Los recordatorios del MVP usan notificaciones locales (móvil) y avisos en pestaña abierta (web), sin servidor de push | Reduce costo y complejidad en R1; el push remoto llega adelantado en R2 | PSH |
| Propiedad explícita por `user_id`, filtros opcionales en `GET /activities` encapsulados en un hook de cliente y hooks de privacidad (`PRV-01`, `PRV-02`) | Permiten extender la agenda a membresía grupal (`study_group_id`, `scope`), sin exponer datos personales ni romper clientes previos | GRP |

---

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Alcance excesivo del MVP | Prioridad MoSCoW: construir primero lo Must y aplazar lo Should si el tiempo aprieta |
| Construir funciones que nadie usa | Validar con 8 a 10 estudiantes antes de construir, medir las metas de 11.2 y condicionar cada release a la evidencia de uso |
| Diferencias de zona horaria entre clientes | Guardar en UTC y convertir siempre en el cliente |
| Apps móviles desactualizadas frente a cambios del backend | Versionar la API (`/api/v1`) y evitar cambios incompatibles |
| Doble trabajo al construir web y móvil | Terminar la web antes de iniciar Flutter; generar clientes desde OpenAPI |
| Recordatorios locales que no se disparan en algunos Android por ahorro de batería | Solicitar los permisos necesarios, guiar al usuario en la configuración y probar en varios dispositivos |
| Recordatorios de actividades creadas en la web que no llegan al móvil hasta sincronizar | Programar al abrir la app y con sincronización periódica en segundo plano; el push remoto adelantado a **R2** lo resuelve del todo |
| Robo de tokens | Access token corto, refresh token rotativo, almacenamiento seguro en móvil |
| Filtración del enlace ICS | Token aleatorio de al menos 128 bits, revocable y regenerable, con límite de peticiones |
| Costo, privacidad y errores de la IA al importar sílabos | Consentimiento previo, límites de tamaño y cuota por usuario, revisión obligatoria antes de guardar y texto del documento tratado solo como dato |
| Enlaces maliciosos (phishing) en las actividades | Solo `http` y `https`, apertura segura, sin visitar los enlaces desde el servidor |
| Migrar a períodos, horario, notas y demás épicas sin romper datos | Seguir las decisiones de la sección 8 desde el MVP y las migraciones descritas en cada épica |
| Usuarios menores de edad usando la app | Edad mínima y aceptación de términos en el registro (AUT-08), sin funciones dirigidas a colegio, y revisión de la normativa local y de las tiendas antes del lanzamiento |
| Costo y abuso del almacenamiento de archivos (R6) | Límites de tamaño por archivo y cuota por usuario, limpieza de archivos huérfanos y almacenamiento de objetos con costo por uso |
| Archivos maliciosos subidos por el usuario (R6) | Nunca ejecutar ni mostrar en línea tipos no seguros, descarga forzada, cabeceras de seguridad y análisis antivirus opcional (ADJ-S05 a ADJ-S08) |
| Acceso indebido a datos de grupos de estudio o filtración de enlaces de invitación (R6) | Validación estricta de membresía activa en cada endpoint, tokens de invitación ≥ 128 bits guardados como hash con expiración/revocación y aislamiento absoluto frente a los datos personales (`GRP`) |

---

## 10. Preguntas abiertas y decisiones tomadas

### 10.1 Preguntas abiertas
| # | Pregunta | Por qué importa | Estado | Decisión final |
|---|---|---|---|---|
| 1 | ~~**Nombre del producto**~~ | Define repositorio, dominio e identidad en tiendas | Cerrada | **Semestr** (`com.semestr.backend`). Pendiente reservar dominio y perfiles en tiendas antes de publicar |
| 2 | ~~**Edad mínima de uso**~~ | Condiciona términos de uso, privacidad y políticas de las tiendas | Cerrada | **18 años** (obligatorio en `AUT-08`) |
| 3 | ~~¿Web y móvil salen a la vez?~~ | Cambia el plan de trabajo y el costo | Cerrada | **Web primero**, validar uso, y **móvil después** (Flutter) |
| 4 | ~~**Modelo de negocio**~~ | Condiciona qué se prioriza desde R2 | Cerrada | **100 % gratuito** (sin tiers de pago ni suscripciones) |
| 5 | ~~**Validación con usuarios**~~ | Evita construir lo que nadie usa | Cerrada | **Ya validado** |
| 6 | ~~¿Trabajas solo o con equipo?~~ | Define el alcance real del MVP y los plazos | Cerrada | **En solitario** (1 desarrollador) |
| 7 | ~~¿La hora de entrega es siempre obligatoria?~~ | Muchas tareas solo tienen día | Cerrada | **No siempre obligatoria, pero fuertemente sugerida**: `all_day = false` por defecto sugiriendo hora, con `all_day = true` opcional (`ACT-09`) |
| 8 | ~~¿Recordatorios también en la web en R1?~~ | Requiere notificaciones de navegador o push | Cerrada | **Sí, también en web en R1**: avisos en pestaña abierta (`REC-04`, prioridad `S`); Web Push en segundo plano llega en R2 con `PSH` |
| 9 | ~~¿Período de gracia al eliminar la cuenta?~~ | Evita pérdidas accidentales, pero retrasa el borrado definitivo | Cerrada | **Sí, con período de gracia** configurable (**30 días** por defecto, cancelable vía `POST /users/me/cancel-deletion`) tras revocar sesiones/ICS (`RN-11`) |
| 10 | ~~**Esquema de notas más común**~~ | Define la plantilla por defecto de 7.4 | Cerrada | **"Examen (parcial) + Permanente por fase"**, considerando explícitamente porcentajes/pesos editables en fases, componentes y notas individuales |
| 11 | ~~**Proveedor y límites de IA** para importar sílabos~~ | Define costo, privacidad y cuota por usuario | Cerrada | **Diferido a evolución futura (R6)**; en R2 `IMP` cubre solo CSV e ICS |
| 12 | ~~**Servicios de despliegue (hosting) y almacenamiento de archivos**~~ | Define proveedor de producción para contenedores Docker, PostgreSQL 18 y archivos en R6 | Cerrada | **Neon** (PostgreSQL 18), **Render** (backend Docker), **Vercel** (frontend web) y **Cloudinary** (archivos R6, tras puerto hexagonal) |
| 13 | ~~¿Se adelanta el push remoto antes de R5?~~ | Los recordatorios son el principal motor de retención | Cerrada | **Adelantado a R2** (aprovechando que la IA pasa a R6) |
| 14 | ~~¿Hay demanda de proyectos personales y laborales y de archivos?~~ | Evita competir con apps generales y gastar en almacenamiento | Cerrada | **Solo si hay evidencia de demanda** en R6 |
| 15 | ~~**Horas por semana y fecha objetivo de lanzamiento**~~ | Define el calendario real de ejecución | Cerrada | **Sin fecha límite fija; avance a ritmo propio** |

### 10.2 Decisiones tomadas
| Decisión | Detalle |
|---|---|
| Nombre del producto | **Semestr** (repositorio `Semestr`, artefacto Maven `com.semestr:backend`, paquete base `com.semestr.backend`) |
| Stack objetivo completo | Backend: **Spring Boot 4.2.x**, **Java 21 LTS** (con ruta a Java 25 LTS), **Maven**, **Spring Modulith 2.2**, **PostgreSQL 18**, **SpringDoc OpenAPI 3.2**, **Docker Compose** y **Testcontainers**. Web: **React 19.3.x**, **TypeScript 6.x**, **Vite 8.x**, **Node.js 26 LTS** (fallback 24 LTS). Móvil: **Flutter 3.50.x** (**Dart 3.14**) |
| Infraestructura y despliegue | **Render** (backend Docker), **Neon** (PostgreSQL 18 gestionado), **Vercel** (web React/Vite) y **Cloudinary** (archivos R6 detrás de un puerto hexagonal). Local y CI mantienen `postgres:18` |
| Gestión y CI/CD | Gestión ágil en **Jira**; pipeline en **GitHub Actions** con etapas: pruebas unitarias/integración/arquitectura (JaCoCo ≥ 80 %), análisis estático (**SonarQube**), pruebas funcionales (**Playwright**), pruebas de rendimiento (**JMeter**), seguridad (**OWASP**), construcción de imagen **Docker** y despliegue a **Render** |
| Alcance de público y edad | Educación superior y posgrado; colegio y menores de edad quedan fuera; **edad mínima confirmada de 18 años** (`AUT-08`) |
| Equipo, ritmo y lanzamiento | Desarrollo **en solitario**, **a ritmo propio** (sin fecha objetivo rígida); producto **100 % gratuito**; lanzamiento **web primero** y **móvil después**; validación de idea ya completada |
| Terminología | "Período académico" (`academic_periods`) y "programa académico" (`programs`) |
| Identificadores | Por módulo (`ACT-03`, `NOT-05`...), estables; criterios de aceptación con prefijo de épica (`CA-PER-01`) |
| Prioridades | MoSCoW (M/S/C) |
| Organización | Roadmap por releases R1 a R6; el MVP en la sección 4 y cada evolución como épica en la sección 7 |
| Incorporaciones al MVP | Recordatorios locales (móvil) y avisos en web (`REC-04`), hora sugerida con `all_day` opcional y `end_date`, captura rápida, vista "Hoy", enlace ICS, caché de lectura, términos y edad mínima (18 años), exportar datos y eliminar cuenta con **período de gracia (30 días)** |
| Reordenamiento del roadmap | **R2** pasa a ser horario, períodos, importación CSV/ICS y **push remoto (`PSH`)**; **R3**, notas y enlaces; **R4**, subtareas, proyectos académicos y programas; **R5**, adaptación por nivel y modo offline completo; **R6** (condicionado a demanda/evolución), archivos (Cloudinary), proyectos personales/laborales, tablero Kanban, **importación/captura con IA** y **grupos de estudio y proyectos grupales (`GRP`)** |
| Notas | Modelo general de componentes con porcentaje/peso en fases, componentes y notas individuales; la plantilla **"Examen (parcial) + Permanente por fase"** queda confirmada como valor por defecto |
| Enlaces antes que archivos | Los enlaces (R3) cubren la mayoría de los casos; los archivos en Cloudinary (R6) y proyectos personales/laborales solo si hay evidencia de demanda |
| Proyectos | En R4 solo proyectos académicos; personales, laborales, hitos y tablero pasan a R6 |
| `period_id` | Obligatorio desde R2; solo será nullable en R6, con proyectos personales y laborales |
| Plan de R1 | Etapas por rebanadas verticales, con condición de salida y metas de éxito medibles |
| Preparación para offline | UUID generables en el cliente, `updated_at` y `deleted_at` en todas las tablas, y caché de lectura |

---

## 11. Plan de trabajo

### 11.1 R1 (MVP): etapas por rebanadas verticales
Cada etapa deja algo que funciona de punta a punta y se puede probar con usuarios, en lugar de construir todo el backend primero.

| Etapa | Semanas | Contenido | Condición para pasar a la siguiente |
|---|---|---|---|
| **0. Fundamentos** | 1–2 (ref.) | Validación y decisiones §10 cerradas; pendientes wireframes de 4 pantallas (Hoy, agenda, crear actividad, calendario), proyecto `web/`, CI y despliegue de prueba en Render + Neon + Vercel | Wireframes validados, `web/` inicializado y "hola mundo" desplegado |
| **1. Núcleo web** | 3–5 (ref.) | Registro con términos y edad mínima 18 años (`AUT-08`), login, cursos, actividades, completar y atrasadas, lista | 5 usuarios crean y completan actividades sin ayuda |
| **2. Calendario y uso diario** | 6–7 (ref.) | Calendario, filtros, vista Hoy, captura rápida, todo el día y hora de fin, enlace ICS, caché de lectura web y página inicial pública (landing web) | Tu uso diario durante una semana sin fricciones graves |
| **3. Móvil núcleo** | 8–10 (ref.) | Flutter con las mismas pantallas y caché de lectura | El mismo flujo completo funciona en el móvil |
| **4. Recordatorios y privacidad** | 11–12 (ref.) | Recordatorios locales (móvil) y en pestaña abierta (web), exportar datos, eliminar cuenta con período de gracia (30 días), cambiar contraseña | Probado en web y al menos 3 dispositivos Android y 1 iPhone |
| **5. Beta y lanzamiento** | 13–14 (ref.) | Beta cerrada, corrección de errores, fichas en las tiendas | Cumplir las metas de 11.2 en la beta |

**Ritmo de trabajo:** Las semanas son **referenciales** (aproximadamente 14 semanas a dedicación completa). El proyecto se desarrolla en solitario y **a ritmo propio**, sin fecha límite fija. La web puede abrirse a una beta pequeña tras completar la Etapa 2, sin esperar al móvil.

### 11.2 Métricas de éxito de R1
Metas iniciales, a calibrar con la beta. Si no se cumplen, se ajusta el producto antes de empezar R2.

| Métrica | Meta inicial |
|---|---|
| Activación: crea al menos 3 actividades en las primeras 48 horas | 60 % |
| Retención a 4 semanas | 30 % o más |
| Actividades completadas por usuario activo por semana | 3 o más |
| Usuarios activos semanales en la beta | 30 |

### 11.3 Releases siguientes
Cada release empieza solo si se cumple su condición de entrada (3.1), y su estimación se define al planificarlo.

| Release | Épicas | Estimación |
|---|---|---|
| R2 | Horario (7.1), períodos (7.2), importación CSV/ICS (7.3), push remoto (7.10) | Por definir |
| R3 | Notas (7.4), enlaces (7.5) | Por definir |
| R4 | Subtareas (7.6), proyectos académicos (7.7), programas (7.8) | Por definir |
| R5 | Niveles (7.9), offline (7.11) | Por definir |
| R6 | Archivos en Cloudinary (7.12), proyectos personales/laborales y tablero (7.7), importación/captura con IA (7.3), grupos de estudio (7.13) | Por definir |

### 11.4 Prácticas de ingeniería
| Práctica | Detalle |
|---|---|
| Repositorio único | Carpetas `backend`, `web`, `mobile` y `docs`, para versionar juntos el contrato de API y las pantallas |
| Contrato primero | Diseñar el OpenAPI de cada rebanada y generar de él los clientes de React y Flutter |
| Pruebas | Unitarias (JUnit 5 + cobertura JaCoCo ≥ 80 %), verificación de límites modulares y hexagonales (Spring Modulith `ApplicationModules.verify()` + ArchUnit), integración (Testcontainers PostgreSQL 18), funcionales E2E (**Playwright**), rendimiento (**JMeter**, objetivo `RNF-07` < 500 ms) e integración en Flutter |
| CI/CD | **GitHub Actions** por etapas: (1) Build + pruebas unitarias/integración/arquitectura + JaCoCo, (2) **SonarQube** Quality Gate, (3) **OWASP** (Dependency-Check SCA y ZAP DAST), (4) pruebas funcionales **Playwright**, (5) pruebas de rendimiento **JMeter**, (6) construcción/publicación de imagen **Docker**, (7) despliegue a entorno objetivo (**Render** para backend Docker, **Neon** para PostgreSQL 18, **Vercel** para web) |
| Gestión de proyecto | **Jira** con épicas alineadas a R1–R6, historias trazables a IDs (`AUT-xx`, `CUR-xx`, `ACT-xx`) y commits/PRs referenciando la clave del ticket |
| Entornos | Desarrollo, prueba y producción, con migraciones de Flyway y respaldos con restauración probada al menos una vez |
| Observabilidad | Registro de errores (por ejemplo Sentry), comprobación de estado y analítica de uso que respete la privacidad |
| Seguridad básica | Límite de intentos de login, secretos fuera del código y revisión con la lista OWASP |
| Definición de terminado | Criterios de aceptación probados, pruebas automáticas, sin errores graves abiertos y documentado en el OpenAPI |
| Ritmo | Sprints de 2 semanas con una demo a ti mismo o a 2 usuarios al final de cada uno |

### 11.5 Próximos pasos inmediatos (Sprint 1)
1. Diseñar los wireframes de las 4 pantallas clave (`SMTR-22`).
2. Inicializar el proyecto Web (`web/`) con React 19.3, TS 6, Vite 8, i18n y CI (`SMTR-23`).
3. Configurar el entorno de staging inicial ("hola mundo") en **Render** + **Neon** (PostgreSQL 18) + **Vercel** (`SMTR-24`).
4. Reservar dominio y preparar perfiles en tiendas antes del lanzamiento público.
