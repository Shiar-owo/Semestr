import { addDaysToDateKey, NEUTRAL_ACTIVITY_COLOR } from '@/features/calendar/calendarEvents';
import { dateInputToUtcIso } from '@/features/activities/dateTimeInput';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import { DEFAULT_TIMEZONE, getLocalDateKey } from '@/lib/date/utc';

const NO_COURSE_KEY = '__none__';

export interface CompletedCourseGroup {
  key: string;
  courseId: string | null;
  courseName: string;
  courseColor: string;
  archived: boolean;
  items: ActivityDto[];
}

export interface CompletedWeekGroup {
  weekStartKey: string;
  weekEndKey: string;
  kind: 'current' | 'previous' | 'other';
  rangeLabel: string;
  items: ActivityDto[];
  courseGroups: CompletedCourseGroup[];
}

function parseDateKeyUtc(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new RangeError(`Clave de fecha inválida: ${dateKey}`);
  }
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function getActivityAnchorTimestamp(activity: ActivityDto): string {
  return activity.completedAt ?? activity.dueDate;
}

function sortByCompletionDesc(a: ActivityDto, b: ActivityDto): number {
  const aTime = new Date(getActivityAnchorTimestamp(a)).getTime();
  const bTime = new Date(getActivityAnchorTimestamp(b)).getTime();
  if (aTime !== bTime) {
    return bTime - aTime;
  }
  return a.title.localeCompare(b.title, 'es');
}

/**
 * Calcula los límites de la semana ISO (lunes a domingo) para una clave YYYY-MM-DD.
 */
export function getWeekBoundsForDateKey(dateKey: string): {
  weekStartKey: string;
  weekEndKey: string;
} {
  const anchor = parseDateKeyUtc(dateKey);
  const utcDay = anchor.getUTCDay(); // 0 = domingo, 1 = lunes, ...
  const offsetToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  const weekStartKey = addDaysToDateKey(dateKey, offsetToMonday);
  const weekEndKey = addDaysToDateKey(weekStartKey, 6);
  return { weekStartKey, weekEndKey };
}

/**
 * Formatea un rango semanal lunes–domingo en español compacto:
 * - mismo mes/año: "7 al 13 dic. 2026"
 * - distinto mes, mismo año: "30 nov. al 6 dic. 2026"
 * - distinto año: "28 dic. 2026 al 3 ene. 2027"
 */
export function formatSpanishWeekRange(weekStartKey: string, weekEndKey: string): string {
  const startDate = parseDateKeyUtc(weekStartKey);
  const endDate = parseDateKeyUtc(weekEndKey);

  const sameYear = startDate.getUTCFullYear() === endDate.getUTCFullYear();
  const sameMonth = sameYear && startDate.getUTCMonth() === endDate.getUTCMonth();

  if (sameMonth) {
    const startDay = new Intl.DateTimeFormat('es-PE', {
      timeZone: 'UTC',
      day: 'numeric',
    }).format(startDate);
    const endFull = new Intl.DateTimeFormat('es-PE', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(endDate);
    return `${startDay} al ${endFull}`;
  }

  if (sameYear) {
    const startDayMonth = new Intl.DateTimeFormat('es-PE', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
    }).format(startDate);
    const endFull = new Intl.DateTimeFormat('es-PE', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(endDate);
    return `${startDayMonth} al ${endFull}`;
  }

  const startFull = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(startDate);
  const endFull = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(endDate);
  return `${startFull} al ${endFull}`;
}

/**
 * Agrupa actividades completadas por curso (orden alfabético en español, "Sin curso" al final).
 */
export function groupCompletedByCourse(
  activities: ActivityDto[],
  courseMap: Map<string, CourseDto>,
  noCourseLabel: string,
): CompletedCourseGroup[] {
  const buckets = new Map<string, CompletedCourseGroup>();

  for (const activity of activities) {
    const course = activity.courseId ? courseMap.get(activity.courseId) : undefined;
    const key = course ? course.id : NO_COURSE_KEY;
    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(activity);
    } else {
      buckets.set(key, {
        key,
        courseId: course?.id ?? null,
        courseName: course?.name ?? noCourseLabel,
        courseColor: course?.color || NEUTRAL_ACTIVITY_COLOR,
        archived: Boolean(course?.archived),
        items: [activity],
      });
    }
  }

  return [...buckets.values()]
    .map((group) => ({
      ...group,
      items: [...group.items].sort(sortByCompletionDesc),
    }))
    .sort((a, b) => {
      if (a.key === NO_COURSE_KEY) return 1;
      if (b.key === NO_COURSE_KEY) return -1;
      return a.courseName.localeCompare(b.courseName, 'es');
    });
}

/**
 * Agrupa actividades completadas por semana ISO (lunes a domingo) en la zona horaria del usuario,
 * usando completedAt con fallback a dueDate. Incluye subgrupos por curso dentro de cada semana.
 */
export function groupCompletedByWeek(
  activities: ActivityDto[],
  courseMap: Map<string, CourseDto>,
  noCourseLabel: string,
  timeZone: string = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): CompletedWeekGroup[] {
  const todayKey = getLocalDateKey(now.toISOString(), timeZone);
  const { weekStartKey: currentWeekStartKey } = getWeekBoundsForDateKey(todayKey);
  const previousWeekStartKey = addDaysToDateKey(currentWeekStartKey, -7);

  const buckets = new Map<string, { weekStartKey: string; weekEndKey: string; items: ActivityDto[] }>();

  for (const activity of activities) {
    const localDayKey = getLocalDateKey(getActivityAnchorTimestamp(activity), timeZone);
    const { weekStartKey, weekEndKey } = getWeekBoundsForDateKey(localDayKey);
    const existing = buckets.get(weekStartKey);
    if (existing) {
      existing.items.push(activity);
    } else {
      buckets.set(weekStartKey, { weekStartKey, weekEndKey, items: [activity] });
    }
  }

  return [...buckets.values()]
    .sort((a, b) => b.weekStartKey.localeCompare(a.weekStartKey))
    .map(({ weekStartKey, weekEndKey, items }) => {
      const sortedItems = [...items].sort(sortByCompletionDesc);
      const kind: CompletedWeekGroup['kind'] =
        weekStartKey === currentWeekStartKey
          ? 'current'
          : weekStartKey === previousWeekStartKey
            ? 'previous'
            : 'other';

      return {
        weekStartKey,
        weekEndKey,
        kind,
        rangeLabel: formatSpanishWeekRange(weekStartKey, weekEndKey),
        items: sortedItems,
        courseGroups: groupCompletedByCourse(sortedItems, courseMap, noCourseLabel),
      };
    });
}

/**
 * Convierte un rango de fechas locales <input type="date"> (YYYY-MM-DD) a límites UTC inclusivos
 * [inicio del día "from", fin del día "to" 23:59:59.999] respetando DST en la zona horaria dada.
 */
export function localDateRangeToUtcBounds(
  fromDate: string,
  toDate: string,
  timeZone: string = DEFAULT_TIMEZONE,
): { from?: string; to?: string } {
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  const trimmedFrom = fromDate.trim();
  const trimmedTo = toDate.trim();

  const bounds: { from?: string; to?: string } = {};
  if (isoPattern.test(trimmedFrom)) {
    bounds.from = dateInputToUtcIso(trimmedFrom, timeZone);
  }
  if (isoPattern.test(trimmedTo)) {
    const nextDayStartMs = new Date(
      dateInputToUtcIso(addDaysToDateKey(trimmedTo, 1), timeZone),
    ).getTime();
    bounds.to = new Date(nextDayStartMs - 1).toISOString();
  }
  return bounds;
}
