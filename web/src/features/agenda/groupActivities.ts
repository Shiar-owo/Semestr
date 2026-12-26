import type { ActivityDto } from '@/lib/api/schema';
import {
  DEFAULT_TIMEZONE,
  getLocalDateKey,
  isActivityOverdue,
  normalizeActivityStatus,
} from '@/lib/date/utc';

export interface GroupedAgendaActivities {
  overdue: ActivityDto[];
  today: ActivityDto[];
  upcoming: ActivityDto[];
  completed: ActivityDto[];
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
