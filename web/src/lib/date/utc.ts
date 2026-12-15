export const DEFAULT_TIMEZONE = 'America/Lima';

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

export function formatUtcInTimeZone(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  return new Intl.DateTimeFormat('es-PE', {
    timeZone,
    ...options,
  }).format(date);
}
