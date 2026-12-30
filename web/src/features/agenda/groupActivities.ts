import { NEUTRAL_ACTIVITY_COLOR } from '@/features/calendar/calendarEvents';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import {
  DEFAULT_TIMEZONE,
  getLocalDateKey,
  isActivityOverdue,
  normalizeActivityStatus,
} from '@/lib/date/utc';

const NO_COURSE_KEY = '__none__';

export interface GroupedAgendaActivities {
  overdue: ActivityDto[];
  today: ActivityDto[];
  upcoming: ActivityDto[];
  completed: ActivityDto[];
}

export interface PendingCourseGroup {
  key: string;
  courseId: string | null;
  courseName: string;
  courseColor: string;
  items: ActivityDto[];
}

/**
 * Agrupa actividades para VIS-01 en: Atrasadas, Hoy, Próximas y Completadas.
 */
export function groupAgendaActivities(
  activities: ActivityDto[],
  timeZone: string = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): GroupedAgendaActivities {
  const groups: GroupedAgendaActivities = {
    overdue: [],
    today: [],
    upcoming: [],
    completed: [],
  };

  const todayKey = getLocalDateKey(now.toISOString(), timeZone);

  for (const activity of activities) {
    if (normalizeActivityStatus(activity.status) === 'COMPLETADA') {
      groups.completed.push(activity);
      continue;
    }

    const overdue = activity.overdue ?? isActivityOverdue(activity, now, timeZone);
    if (overdue) {
      groups.overdue.push(activity);
      continue;
    }

    const dueKey = getLocalDateKey(activity.dueDate, timeZone);
    const endKey = activity.endDate ? getLocalDateKey(activity.endDate, timeZone) : dueKey;
    const isDueToday = dueKey <= todayKey && todayKey <= endKey;
    if (isDueToday) {
      groups.today.push(activity);
    } else {
      groups.upcoming.push(activity);
    }
  }

  return groups;
}

/**
 * Agrupa actividades pendientes por curso (orden alfabético en español, "Sin curso" al final).
 * Dentro de cada grupo ordena por dueDate ascendente.
 */
export function groupPendingByCourse(
  activities: ActivityDto[],
  courseMap: Map<string, CourseDto>,
  noCourseLabel: string,
): PendingCourseGroup[] {
  const buckets = new Map<string, PendingCourseGroup>();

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
        items: [activity],
      });
    }
  }

  return [...buckets.values()]
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => {
        const diff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        if (diff !== 0) return diff;
        return a.title.localeCompare(b.title, 'es');
      }),
    }))
    .sort((a, b) => {
      if (a.key === NO_COURSE_KEY) return 1;
      if (b.key === NO_COURSE_KEY) return -1;
      return a.courseName.localeCompare(b.courseName, 'es');
    });
}
