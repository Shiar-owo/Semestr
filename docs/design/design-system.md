# Sistema Visual Base — Semestr (`SMTR-62`)

Este documento define los tokens visuales base de **Semestr** para web (`web/src/styles/tokens.css` vía Tailwind CSS v4 `@theme`) y futuro móvil (`mobile/`).

## 1. Tipografía

| Uso | Familia | Pesos | Notas |
|---|---|---|---|
| Interfaz y títulos (`--font-sans`) | `Plus Jakarta Sans`, `Inter`, `system-ui`, `sans-serif` | 400, 500, 600, 700 | Jerarquía limpia y legible en densidades de agenda |
| Códigos, horas y fechas (`--font-mono`) | `JetBrains Mono`, `ui-monospace`, `monospace` | 400, 500 | Códigos de curso (`MAT-201`), horas (`10:00–12:00`), badges |

## 2. Colores de Marca y Superficies

| Token CSS | Hex | Uso |
|---|---|---|
| `--color-brand-50` | `#EEF2FF` | Fondos suaves de selección y chips activos |
| `--color-brand-500` | `#4F46E5` | Íconos activos, focus ring, acentos primarios |
| `--color-brand-600` | `#4338CA` | Botón primario (CTA) |
| `--color-brand-700` | `#3730A3` | Hover de botón primario |
| `--color-surface-canvas` | `#F8FAFC` | Fondo general de la aplicación |
| `--color-surface-card` | `#FFFFFF` | Tarjetas, modales, barra lateral |
| `--color-surface-subtle` | `#F1F5F9` | Cabeceras secundarias, inputs en reposo, badges neutros |
| `--color-border-subtle` | `#E2E8F0` | Divisores, bordes de tarjetas e inputs |
| `--color-text-primary` | `#0F172A` | Títulos y texto principal |
| `--color-text-secondary` | `#475569` | Descripciones, subtítulos, etiquetas de campo |
| `--color-text-muted` | `#64748B` | Metadatos, placeholders, horas secundarias |

## 3. Estados de Actividad (`RN-03`, `RN-04`)

> **Regla `RN-04`:** `ATRASADA` nunca se almacena en base de datos; se calcula dinámicamente cuando `status == PENDIENTE` y la fecha límite efectiva (`end_date ?? due_date`, o fin del día en la zona horaria del usuario si `all_day == true`) ya pasó.
> **Evolución R6 (§8):** Cualquier estado desconocido recibido desde el backend (por ejemplo `EN_PROGRESO` en tableros Kanban de R6) debe renderizarse como `PENDIENTE`.

| Estado | Texto (`--color-status-*`) | Fondo (`--color-status-*-bg`) | Borde (`--color-status-*-border`) | Regla visual |
|---|---|---|---|---|
| `PENDIENTE` | `#2563EB` | `#EFF6FF` | `#BFDBFE` | Activa, en plazo |
| `ATRASADA` | `#DC2626` | `#FEF2F2` | `#FECACA` | Bloque destacado en Hoy/Agenda; nunca se oculta (`ACT-08`) |
| `COMPLETADA` | `#059669` | `#ECFDF5` | `#A7F3D0` | Título tachado suavemente, `completed_at` visible en detalle |

## 4. Prioridades (`ACT-03`)

| Prioridad | Texto (`--color-priority-*`) | Fondo (`--color-priority-*-bg`) | Etiqueta UI |
|---|---|---|---|
| `ALTA` | `#EA580C` | `#FFF7ED` | Alta |
| `MEDIA` | `#CA8A04` | `#FEFCE8` | Media |
| `BAJA` | `#64748B` | `#F1F5F9` | Baja |

## 5. Paleta de Cursos (`CUR-01`, `VIS-03`)

Ocho colores de alto contraste para distinguir cursos en tarjetas y calendario:

| Token | Hex | Nombre sugerido |
|---|---|---|
| `--color-course-1` | `#2563EB` | Azul cobalto |
| `--color-course-2` | `#059669` | Verde esmeralda |
| `--color-course-3` | `#7C3AED` | Violeta |
| `--color-course-4` | `#D97706` | Ámbar |
| `--color-course-5` | `#DB2777` | Magenta |
| `--color-course-6` | `#0891B2` | Cian |
| `--color-course-7` | `#EA580C` | Naranja |
| `--color-course-8` | `#475569` | Pizarra |

## 6. Patrones de Navegación Responsivos

- **Desktop (`>= 1024px`):**
  - Barra lateral izquierda fija (`240px`) con navegación principal: **Hoy**, **Agenda**, **Calendario**, **Cursos**, **Ajustes / ICS**.
  - Barra superior con título de vista, indicador de zona horaria/última actualización y CTA primario **"+ Nueva actividad"**.
- **Móvil (`< 768px`):**
  - Cabecera compacta con indicador de estado/caché (`VIS-11`).
  - Barra inferior fija (*Bottom Navigation*) con 4 accesos: **Hoy**, **Agenda**, **Calendario**, **Cursos**.
  - Botón flotante (**FAB**) inferior derecho para abrir **Captura rápida / Crear actividad** en un paso.

## 7. Formularios y Campos Obligatorios (`SMTR-170`)

- Todo campo obligatorio se indica con un asterisco rojo (`*`, token `--color-status-overdue`) mediante el componente reutilizable `FormLabel` (pseudoelemento CSS `::after` + `data-required="true"` para preservar el nombre accesible exacto del `<label>`), acompañado del atributo HTML `required`.
- Los campos opcionales y de solo lectura no muestran `*`.
- Cada formulario incluye la leyenda `"Los campos marcados con * son obligatorios."` (`RequiredFieldsNote`).

## 8. Modo Oscuro (`SMTR-171`)

Soporta tres preferencias persistidas en `localStorage` (`semestr.theme`): **Claro** (`light`), **Oscuro** (`dark`) y **Sistema** (`system`). Se aplica mediante la clase `.dark` en `<html>` con script anti-FOUC en `web/index.html`.

| Token CSS | Claro | Oscuro (`.dark`) | Uso |
|---|---|---|---|
| `--color-surface-canvas` | `#f8fafc` | `#0b1120` | Fondo general |
| `--color-surface-card` | `#ffffff` | `#111827` | Tarjetas, modales y barra lateral |
| `--color-surface-subtle` | `#f1f5f9` | `#1e293b` | Superficies secundarias |
| `--color-border-subtle` | `#e2e8f0` | `#334155` | Bordes y divisores |
| `--color-text-primary` | `#0f172a` | `#f8fafc` | Texto principal |
| `--color-text-secondary` | `#475569` | `#cbd5e1` | Texto secundario |
| `--color-text-muted` | `#64748b` | `#94a3b8` | Ayudas y metadatos |
| `--color-brand-50` | `#eef2ff` | `#1e1b4b` | Fondo suave de marca |
| `--color-brand-text` | `#4338ca` | `#a5b4fc` | Enlaces y acentos de texto de marca |
