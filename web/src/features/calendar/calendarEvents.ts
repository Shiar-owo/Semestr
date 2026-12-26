import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import {
  DEFAULT_TIMEZONE,
  getLocalDateKey,
  isActivityOverdue,
  normalizeActivityStatus,
} from '@/lib/date/utc';

export const NEUTRAL_ACTIVITY_COLOR = '#64748B';
export const OVERDUE_BORDER_COLOR = '#DC2626';

export interface CalendarEventExtendedProps {
  activity: ActivityDto;
  course?: CourseDto;
  isCompleted: boolean;
  isOverdue: boolean;
}

export interface SemestrCalendarEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay: boolean;
  color: string;
  contrastColor: string;
  className: string;
  extendedProps: CalendarEventExtendedProps;
}

/**
 * Convierte el rango visible [start, end) de FullCalendar a [from, to] inclusivo (CA-05),
 * restando 1 ms al límite exclusivo `end` para no incluir eventos que empiezan a las 00:00
 * del día siguiente al rango visible.
 */
export function computeQueryRangeFromVisibleDates(
  start: Date,
  end: Date,
): { from: string; to: string } {
  const safeEndMs = Math.max(start.getTime(), end.getTime() - 1);
  return {
    from: start.toISOString(),
    to: new Date(safeEndMs).toISOString(),
  };
}

/**
 * Aritmética pura sobre clave local YYYY-MM-DD inmune a DST del navegador.
 */
export function addDaysToDateKey(dateKey: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new RangeError(`Clave de fecha inválida: ${dateKey}`);
  }
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  const nextYear = utc.getUTCFullYear();
  const nextMonth = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const nextDay = String(utc.getUTCDate()).padStart(2, '0');
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

/**
 * Mapea una actividad del API a un evento de FullCalendar v7 respetando:
 * - color hexadecimal del curso o color neutro si no tiene curso (VIS-03)
 * - duración `endDate` y eventos `allDay` con fecha final exclusiva +1 día (CA-08)
 * - distinción visual de completadas y atrasadas (RN-04)
 */
export function mapActivityToCalendarEvent(
  activity: ActivityDto,
  course: CourseDto | undefined,
  timeZone: string = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): SemestrCalendarEvent {
  const isCompleted = normalizeActivityStatus(activity.status) === 'COMPLETADA';
  const isOverdue = !isCompleted && (activity.overdue ?? isActivityOverdue(activity, now, timeZone));
  const baseColor = course?.color || NEUTRAL_ACTIVITY_COLOR;

  const classes = ['semestr-cal-event'];
  if (isCompleted) {
    classes.push('semestr-cal-event--completed');
  } else if (isOverdue) {
    classes.push('semestr-cal-event--overdue');
  }

  if (activity.allDay) {
    const startKey = getLocalDateKey(activity.dueDate, timeZone);
    const endKey = activity.endDate
      ? getLocalDateKey(activity.endDate, timeZone)
      : startKey;
    return {
      id: activity.id,
      title: activity.title,
      start: startKey,
      end: addDaysToDateKey(endKey, 1),
      allDay: true,
      color: baseColor,
      contrastColor: '#FFFFFF',
      className: classes.join(' '),
      extendedProps: { activity, course, isCompleted, isOverdue },
    };
  }

  return {
    id: activity.id,
    title: activity.title,
    start: activity.dueDate,
    end: activity.endDate ?? undefined,
    allDay: false,
    color: baseColor,
    contrastColor: '#FFFFFF',
    className: classes.join(' '),
    extendedProps: { activity, course, isCompleted, isOverdue },
  };
}

/**
 * Filtra y ordena las actividades que caen o se solapan en un día local YYYY-MM-DD.
 * Primero pendientes/atrasadas, luego completadas; dentro de cada grupo por dueDate ascendente.
 */
export function getActivitiesForLocalDay(
  activities: ActivityDto[],
  dayKey: string,
  timeZone: string = DEFAULT_TIMEZONE,
): ActivityDto[] {
  return activities
    .filter((activity) => {
      const startKey = getLocalDateKey(activity.dueDate, timeZone);
      const endKey = activity.endDate ? getLocalDateKey(activity.endDate, timeZone) : startKey;
      return startKey <= dayKey && dayKey <= endKey;
    })
    .sort((a, b) => {
      const aDone = normalizeActivityStatus(a.status) === 'COMPLETADA' ? 1 : 0;
      const bDone = normalizeActivityStatus(b.status) === 'COMPLETADA' ? 1 : 0;
      if (aDone !== bDone) {
        return aDone - bDone;
      }
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
}
