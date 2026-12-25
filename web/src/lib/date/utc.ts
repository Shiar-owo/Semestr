import type { DateFormatPreference } from '@/lib/api/types';

export const DEFAULT_TIMEZONE = 'America/Lima';

export const DEFAULT_DATE_FORMAT: DateFormatPreference = 'WEEKDAY_LONG';

export const DATE_FORMAT_VALUES: readonly DateFormatPreference[] = [
  'WEEKDAY_LONG',
  'WEEKDAY_SHORT',
  'MEDIUM',
  'SHORT',
  'ISO',
] as const;

export type NormalizedActivityStatus = 'PENDIENTE' | 'COMPLETADA';

export interface OverdueComparableActivity {
  status: string;
  dueDate: string;
  endDate?: string | null;
  allDay?: boolean;
}

/**
 * Trata cualquier estado futuro desconocido (ej. EN_PROGRESO en R6) como PENDIENTE (§8).
 */
export function normalizeActivityStatus(status: string): NormalizedActivityStatus {
  return status === 'COMPLETADA' ? 'COMPLETADA' : 'PENDIENTE';
}

export function resolveDateFormat(format?: string | null): DateFormatPreference {
  if (format && (DATE_FORMAT_VALUES as readonly string[]).includes(format)) {
    return format as DateFormatPreference;
  }
  return DEFAULT_DATE_FORMAT;
}

function capitalizeFirst(value: string): string {
  if (!value) {
    return value;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Devuelve YYYY-MM-DD de un timestamp UTC ISO en la zona horaria del usuario (RNF-15).
 */
export function getLocalDateKey(isoUtc: string, timeZone: string = DEFAULT_TIMEZONE): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Fecha UTC inválida: ${isoUtc}`);
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Evalúa RN-04 dinámicamente (nunca se almacena ATRASADA):
 * - Completadas nunca están atrasadas.
 * - Fecha límite efectiva: endDate ?? dueDate.
 * - En todo el día (allDay), vence al terminar ese día en la zona horaria del usuario.
 */
export function isActivityOverdue(
  activity: OverdueComparableActivity,
  now: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE,
): boolean {
  if (normalizeActivityStatus(activity.status) === 'COMPLETADA') {
    return false;
  }

  const effectiveIso = activity.endDate ?? activity.dueDate;
  const effectiveDate = new Date(effectiveIso);
  if (Number.isNaN(effectiveDate.getTime())) {
    return false;
  }

  if (activity.allDay) {
    const nowDay = getLocalDateKey(now.toISOString(), timeZone);
    const dueDay = getLocalDateKey(effectiveIso, timeZone);
    return nowDay > dueDay;
  }

  return effectiveDate.getTime() < now.getTime();
}

export function formatDateOnlyInTimeZone(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE,
  dateFormat: DateFormatPreference = DEFAULT_DATE_FORMAT,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }

  const resolved = resolveDateFormat(dateFormat);
  switch (resolved) {
    case 'WEEKDAY_LONG':
      return capitalizeFirst(
        new Intl.DateTimeFormat('es-PE', {
          timeZone,
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(date),
      );
    case 'WEEKDAY_SHORT':
      return capitalizeFirst(
        new Intl.DateTimeFormat('es-PE', {
          timeZone,
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(date),
      );
    case 'MEDIUM':
      return new Intl.DateTimeFormat('es-PE', {
        timeZone,
        dateStyle: 'medium',
      }).format(date);
    case 'SHORT':
      return new Intl.DateTimeFormat('es-PE', {
        timeZone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(date);
    case 'ISO':
      return getLocalDateKey(isoUtc, timeZone);
  }
}

export function formatTimeOnlyInTimeZone(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  return new Intl.DateTimeFormat('es-PE', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

export function formatUtcInTimeZone(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE,
  formatOrOptions?: DateFormatPreference | Intl.DateTimeFormatOptions,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  if (formatOrOptions && typeof formatOrOptions === 'object') {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone,
      ...formatOrOptions,
    }).format(date);
  }

  const resolved = resolveDateFormat(formatOrOptions);
  return `${formatDateOnlyInTimeZone(isoUtc, timeZone, resolved)}, ${formatTimeOnlyInTimeZone(isoUtc, timeZone)}`;
}
