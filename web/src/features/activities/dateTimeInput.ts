import type { ActivityDto, CreateActivityRequestDto } from '@/lib/api/schema';
import type { DateFormatPreference } from '@/lib/api/types';
import {
  DEFAULT_DATE_FORMAT,
  DEFAULT_TIMEZONE,
  formatDateOnlyInTimeZone,
  formatTimeOnlyInTimeZone,
  formatUtcInTimeZone,
  getLocalDateKey,
  resolveDateFormat,
} from '@/lib/date/utc';
import type { ActivityFormValues } from './activitySchema';

interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function getZonedDateParts(date: Date, timeZone: string): DateParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes): number => {
    const raw = parts.find((p) => p.type === type)?.value ?? '0';
    return Number.parseInt(raw, 10);
  };

  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') === 24 ? 0 : read('hour'),
    minute: read('minute'),
    second: read('second'),
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Convierte un timestamp ISO UTC a un valor YYYY-MM-DDTHH:mm en la zona horaria del usuario.
 */
export function utcIsoToDateTimeLocal(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const parts = getZonedDateParts(date, timeZone);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

/**
 * Convierte un timestamp ISO UTC a un valor YYYY-MM-DD en la zona horaria del usuario.
 */
export function utcIsoToDateInput(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return getLocalDateKey(isoUtc, timeZone);
}

/**
 * Convierte un valor de <input type="datetime-local"> (YYYY-MM-DDTHH:mm)
 * interpretado en la zona horaria del usuario a ISO UTC (`...Z`).
 */
export function dateTimeLocalToUtcIso(
  localValue: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(localValue.trim());
  if (!match) {
    throw new RangeError(`Fecha y hora local inválida: ${localValue}`);
  }

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const hour = Number.parseInt(match[4], 10);
  const minute = Number.parseInt(match[5], 10);

  const utcGuessMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let candidateMs = utcGuessMs;

  // Dos iteraciones resuelven cambios de horario de verano (DST).
  for (let i = 0; i < 2; i += 1) {
    const parts = getZonedDateParts(new Date(candidateMs), timeZone);
    const asUtcMs = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
      0,
    );
    const offsetMs = asUtcMs - candidateMs;
    candidateMs = utcGuessMs - offsetMs;
  }

  return new Date(candidateMs).toISOString();
}

/**
 * Convierte un valor de <input type="date"> (YYYY-MM-DD) al inicio del día en la zona horaria del usuario en UTC.
 */
export function dateInputToUtcIso(
  dateValue: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  return dateTimeLocalToUtcIso(`${dateValue.trim()}T00:00`, timeZone);
}

/**
 * Sugiere la fecha por defecto para una nueva actividad: hoy a las 23:59
 * en la zona horaria del usuario.
 */
export function getDefaultDueDateLocal(
  timeZone: string = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): string {
  const parts = getZonedDateParts(now, timeZone);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T23:59`;
}

/**
 * Formatea en vivo un valor local de <input type="datetime-local"> (YYYY-MM-DDTHH:mm)
 * según la zona horaria y el formato de fecha configurados en el perfil.
 */
export function formatLocalDateTimePreview(
  localValue: string,
  timeZone: string = DEFAULT_TIMEZONE,
  dateFormat: DateFormatPreference = DEFAULT_DATE_FORMAT,
): string | null {
  const trimmed = localValue.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return null;
  }
  try {
    const isoUtc = dateTimeLocalToUtcIso(trimmed, timeZone);
    return formatUtcInTimeZone(isoUtc, timeZone, resolveDateFormat(dateFormat));
  } catch {
    return null;
  }
}

/**
 * Formatea en vivo un valor local de <input type="date"> (YYYY-MM-DD)
 * según la zona horaria y el formato de fecha configurados en el perfil.
 */
export function formatLocalDatePreview(
  dateValue: string,
  timeZone: string = DEFAULT_TIMEZONE,
  dateFormat: DateFormatPreference = DEFAULT_DATE_FORMAT,
): string | null {
  const trimmed = dateValue.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }
  try {
    const isoUtc = dateInputToUtcIso(trimmed, timeZone);
    return formatDateOnlyInTimeZone(isoUtc, timeZone, resolveDateFormat(dateFormat));
  } catch {
    return null;
  }
}

/**
 * Formatea fecha/rango de una actividad respetando all_day, end_date, zona horaria y formato de fecha del usuario.
 */
export function formatActivitySchedule(
  activity: Pick<ActivityDto, 'dueDate' | 'endDate' | 'allDay'>,
  timeZone: string,
  allDayLabel: string,
  dateFormat: DateFormatPreference = DEFAULT_DATE_FORMAT,
): string {
  const resolved = resolveDateFormat(dateFormat);

  if (activity.allDay) {
    const dateLabel = formatDateOnlyInTimeZone(activity.dueDate, timeZone, resolved);
    return `${dateLabel} · ${allDayLabel}`;
  }

  if (activity.endDate) {
    const dueKey = getLocalDateKey(activity.dueDate, timeZone);
    const endKey = getLocalDateKey(activity.endDate, timeZone);
    if (dueKey === endKey) {
      const dateLabel = formatDateOnlyInTimeZone(activity.dueDate, timeZone, resolved);
      const startTime = formatTimeOnlyInTimeZone(activity.dueDate, timeZone);
      const endTime = formatTimeOnlyInTimeZone(activity.endDate, timeZone);
      return `${dateLabel}, ${startTime}–${endTime}`;
    }
    return `${formatUtcInTimeZone(activity.dueDate, timeZone, resolved)} – ${formatUtcInTimeZone(activity.endDate, timeZone, resolved)}`;
  }

  return formatUtcInTimeZone(activity.dueDate, timeZone, resolved);
}

/**
 * Construye el payload unificado para POST /activities y PATCH /activities/{id}.
 */
export function buildActivityPayload(
  values: ActivityFormValues,
  timeZone: string = DEFAULT_TIMEZONE,
): CreateActivityRequestDto {
  const remindRaw = values.remindBeforeMinutes.trim();
  const remindBeforeMinutes = remindRaw ? Number.parseInt(remindRaw, 10) : null;
  const dueDate = values.allDay
    ? dateInputToUtcIso(values.dueDateOnly, timeZone)
    : dateTimeLocalToUtcIso(values.dueDateLocal, timeZone);
  const endDate =
    !values.allDay && values.endDateLocal.trim()
      ? dateTimeLocalToUtcIso(values.endDateLocal, timeZone)
      : null;

  return {
    title: values.title.trim(),
    allDay: values.allDay,
    dueDate,
    endDate,
    courseId: values.courseId.trim() || null,
    type: values.type,
    priority: values.priority,
    remindBeforeMinutes,
    description: values.description.trim() || null,
  };
}

/**
 * Construye el payload de captura rápida (ACT-10): título y fecha obligatorios,
 * más curso/descripción opcionales cuando el usuario los indica, dejando que el
 * backend aplique defaults seguros (type=TAREA, priority=MEDIA, allDay=false).
 */
export function buildQuickCapturePayload(
  title: string,
  dueDateLocal: string,
  timeZone: string = DEFAULT_TIMEZONE,
  allDay = false,
  dueDateOnly?: string,
  courseId?: string,
  description?: string,
): CreateActivityRequestDto {
  const payload: CreateActivityRequestDto =
    allDay && dueDateOnly
      ? {
          title: title.trim(),
          dueDate: dateInputToUtcIso(dueDateOnly, timeZone),
          allDay: true,
        }
      : {
          title: title.trim(),
          dueDate: dateTimeLocalToUtcIso(dueDateLocal, timeZone),
        };

  const trimmedCourseId = courseId?.trim();
  if (trimmedCourseId) {
    payload.courseId = trimmedCourseId;
  }
  const trimmedDescription = description?.trim();
  if (trimmedDescription) {
    payload.description = trimmedDescription;
  }

  return payload;
}
