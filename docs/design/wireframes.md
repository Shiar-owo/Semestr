# Wireframes — 4 Pantallas Clave del MVP (`SMTR-60`)

Diseño estructural para Web y Móvil de las cuatro pantallas principales de Semestr R1. Ver prototipo interactivo en [wireframes-preview.html](file:///home/shiarowo/PERSONAL/Semestr/docs/design/wireframes-preview.html) y tokens visuales en [design-system.md](file:///home/shiarowo/PERSONAL/Semestr/docs/design/design-system.md).

---

## 1. Pantalla **Hoy** (`VIS-09`, `VIS-08`)

**Objetivo:** Mostrar de inmediato qué requiere atención hoy y qué está vencido, sin navegar entre menús (`CA-09`).

### Jerarquía de información (Web & Móvil)
1. **Cabecera + Resumen semanal (`VIS-08`):** 3 tarjetas métricas compactas:
   - *Atrasadas* (rojo `#DC2626`)
   - *Para hoy* (azul `#2563EB`)
   - *Completadas esta semana* (verde `#059669`)
2. **Caja de captura rápida inline (`ACT-10`):** input rápido `"Ej: Informe de laboratorio"` + fecha (hora sugerida por defecto) + botón `Agregar`.
3. **Bloque Atrasadas (`ACT-08`, `RN-04`):** visible arriba cuando hay ≥ 1 actividad vencida. Nunca se oculta ni archiva automáticamente. Cada tarjeta muestra checkbox de completar, título, chip de curso con su color, badge de tipo/prioridad y fecha vencida.
4. **Bloque Hoy:** actividades cuya fecha límite (`end_date ?? due_date`) cae en el día actual según la zona horaria del usuario (`America/Lima` por defecto).

### Estado vacío
- Sin atrasadas ni pendientes hoy: mensaje positivo *"Día despejado. No tienes entregas pendientes para hoy."* + CTA *"+ Crear actividad"*.

---

## 2. Pantalla **Agenda** (`VIS-01`, `VIS-05`, `VIS-06`)

**Objetivo:** Vista de lista completa con búsqueda y filtros combinables.

### Estructura
1. **Barra de filtros encapsulada (§8):**
   - Campo de búsqueda por texto `q` (título y descripción).
   - Selectores combinables: **Curso**, **Tipo** (`TAREA`, `EXAMEN`, `PROYECTO`, `EXPOSICION`, `OTRO`), **Estado** (`Todas`, `Pendientes`, `Atrasadas`, `Completadas`), **Prioridad** (`ALTA`, `MEDIA`, `BAJA`).
   - Botón `Limpiar filtros` visible solo cuando hay filtros activos.
   - *Espacio reservado (§8):* zona contigua pensada para añadir selectores de `Período` (R2), `Programa` (R4) y `Contexto` (R4/R6) sin rediseñar la pantalla.
2. **Grupos de lista (`VIS-01`):**
   - **Atrasadas**
   - **Hoy**
   - **Próximas**
   - **Completadas** (colapsable o filtrable para no saturar).

### Adaptación Móvil
- Barra de búsqueda fija arriba + fila de chips desplazables horizontalmente para filtros rápidos (`Curso`, `Estado`, `Tipo`, `Prioridad`).

---

## 3. Modal / Drawer **Crear o Editar Actividad** (`ACT-01..03`, `ACT-09`, `ACT-10`, `REC-02`)

**Objetivo:** Permitir registro en 5 segundos (*Captura rápida*) o registro detallado sin fricción.

### Modos
1. **Modo Captura rápida (`ACT-10`, por defecto al abrir desde botón rápido):**
   - **Título** (obligatorio).
   - **Fecha de entrega** (obligatoria) + **hora sugerida por defecto** (`23:59` o próxima hora hábil; editable).
   - Toggle **"Todo el día"** (`all_day`, en `false` por defecto). Si se activa, oculta la hora de inicio y fin.
   - Enlace/tab **"Más opciones"** para expandir al modo completo.
2. **Modo Completo (`ACT-01`, `ACT-09`, `REC-02`):**
   - Todo lo anterior más:
   - **Curso** (opcional, selector con punto de color).
   - **Tipo** (`TAREA`, `EXAMEN`, `PROYECTO`, `EXPOSICION`, `OTRO`) y **Prioridad** (`BAJA`, `MEDIA`, `ALTA`).
   - **Hora de fin opcional** (`end_date`): valida `end_date >= due_date` (`RN-08`); útil para exámenes/exposiciones (ej. `10:00–12:00`).
   - **Recordatorio (`REC-02`):** usar valor por defecto del usuario o personalizar (`Sin recordatorio`, `15 min`, `1 hora`, `1 día antes`).
   - **Descripción** (opcional).

### Adaptación Web vs Móvil
- **Web:** Modal centrado (`max-width: 560px`) con cierre por `Esc` o clic fuera.
- **Móvil:** Bottom sheet / pantalla completa deslizante con botón `Guardar` fijo abajo.

---

## 4. Pantalla **Calendario** (`VIS-02..04`, `VIS-10`)

**Objetivo:** Visualizar carga académica en **Mes**, **Semana** o **Día**, diferenciando actividades por color de curso y consultando detalle al instante.

### Estructura
1. **Barra superior del calendario:**
   - Navegación `< Anterior`, `Hoy`, `Siguiente >` y título del rango (`Diciembre 2026`).
   - Selector de modo: **Mes** | **Semana** | **Día** (`VIS-02`).
   - Botón secundario **"Suscribir ICS"** (`VIS-10`) para copiar o gestionar el enlace privado de solo lectura.
2. **Grilla / Vista temporal:**
   - **Mes:** grilla de 7 columnas (Lun–Dom) con píldoras de actividad coloreadas por su curso (`VIS-03`). Las actividades `all_day` muestran badge `"Todo el día"`; las que tienen rango horario muestran `"10:00–12:00"`.
   - **Semana / Día:** lista o franja diaria con bloques horarios claros y sección superior para actividades `all_day`.
3. **Panel / Drawer de detalle (`VIS-04`, `VIS-07`):**
   - En Web: panel lateral derecho al seleccionar un día o actividad, mostrando todas las entregas del día y botones rápidos (`Completar` / `Reabrir`, `Editar`, `Eliminar`).
   - En Móvil: lista de entregas del día seleccionado justo debajo del calendario mensual + bottom sheet de detalle.
