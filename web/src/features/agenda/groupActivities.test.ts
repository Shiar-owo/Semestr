import { describe, expect, it } from 'vitest';
import type { ActivityDto } from '@/lib/api/schema';
import { groupAgendaActivities } from './groupActivities';

function makeActivity(overrides: Partial<ActivityDto>): ActivityDto {
  return {
    id: overrides.id ?? 'a-1',
    title: overrides.title ?? 'Actividad',
    type: overrides.type ?? 'TAREA',
    dueDate: overrides.dueDate ?? '2026-12-23T20:00:00Z',
    endDate: overrides.endDate ?? null,
    allDay: overrides.allDay ?? false,
    priority: overrides.priority ?? 'MEDIA',
    status: overrides.status ?? 'PENDIENTE',
    overdue: overrides.overdue,
    ...overrides,
  };
}

describe('groupAgendaActivities', () => {
  it('groups activities into overdue, today, upcoming, and completed in America/Lima', () => {
    // 2026-12-23T18:00:00Z == 2026-12-23 13:00 America/Lima
    const now = new Date('2026-12-23T18:00:00Z');

    const grouped = groupAgendaActivities(
      [
        makeActivity({ id: 'overdue', dueDate: '2026-12-22T18:00:00Z', overdue: true }),
        makeActivity({ id: 'today', dueDate: '2026-12-23T23:00:00Z', overdue: false }),
        makeActivity({ id: 'upcoming', dueDate: '2026-12-26T15:00:00Z', overdue: false }),
        makeActivity({ id: 'completed', status: 'COMPLETADA', dueDate: '2026-12-20T15:00:00Z' }),
      ],
      'America/Lima',
      now,
    );

    expect(grouped.overdue.map((a) => a.id)).toEqual(['overdue']);
    expect(grouped.today.map((a) => a.id)).toEqual(['today']);
    expect(grouped.upcoming.map((a) => a.id)).toEqual(['upcoming']);
    expect(grouped.completed.map((a) => a.id)).toEqual(['completed']);
  });
});
