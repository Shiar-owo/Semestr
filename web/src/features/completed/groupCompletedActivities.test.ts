import { describe, expect, it } from 'vitest';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import {
  formatSpanishWeekRange,
  getWeekBoundsForDateKey,
  groupCompletedByCourse,
  groupCompletedByWeek,
  localDateRangeToUtcBounds,
} from './groupCompletedActivities';

const COURSES: CourseDto[] = [
  { id: 'c-alg', name: 'Álgebra Lineal', color: '#2563EB', archived: false },
  { id: 'c-fis', name: 'Física I', color: '#059669', archived: true },
];

const COURSE_MAP = new Map<string, CourseDto>(COURSES.map((c) => [c.id, c]));

function makeActivity(overrides: Partial<ActivityDto> & Pick<ActivityDto, 'id' | 'title'>): ActivityDto {
  return {
    type: 'TAREA',
    priority: 'MEDIA',
    status: 'COMPLETADA',
    allDay: false,
    dueDate: '2026-12-20T23:59:00Z',
    completedAt: '2026-12-20T15:00:00Z',
    ...overrides,
  };
}

describe('groupCompletedActivities', () => {
  it('computes ISO Monday-Sunday week bounds', () => {
    // Domingo 27 dic 2026 pertenece a la semana lunes 21 – domingo 27 dic 2026
    expect(getWeekBoundsForDateKey('2026-12-27')).toEqual({
      weekStartKey: '2026-12-21',
      weekEndKey: '2026-12-27',
    });
    // Lunes 28 dic 2026 inicia la siguiente semana
    expect(getWeekBoundsForDateKey('2026-12-28')).toEqual({
      weekStartKey: '2026-12-28',
      weekEndKey: '2027-01-03',
    });
  });

  it('formats Spanish week ranges for same-month, cross-month, and cross-year', () => {
    expect(formatSpanishWeekRange('2026-12-07', '2026-12-13')).toMatch(/^7 al 13 dic\.? 2026$/);
    expect(formatSpanishWeekRange('2026-11-30', '2026-12-06')).toMatch(
      /^30 nov\.? al 6 dic\.? 2026$/,
    );
    expect(formatSpanishWeekRange('2026-12-28', '2027-01-03')).toMatch(
      /^28 dic\.? 2026 al 3 ene\.? 2027$/,
    );
  });

  it('groups by course alphabetically in Spanish and puts "Sin curso" last', () => {
    const activities = [
      makeActivity({ id: 'a1', title: 'Trámite', courseId: null }),
      makeActivity({
        id: 'a2',
        title: 'Guía 1',
        courseId: 'c-fis',
        completedAt: '2026-12-22T15:00:00Z',
      }),
      makeActivity({
        id: 'a3',
        title: 'Matriz 2',
        courseId: 'c-alg',
        completedAt: '2026-12-24T15:00:00Z',
      }),
      makeActivity({
        id: 'a4',
        title: 'Matriz 1',
        courseId: 'c-alg',
        completedAt: '2026-12-21T15:00:00Z',
      }),
    ];

    const groups = groupCompletedByCourse(activities, COURSE_MAP, 'Sin curso');
    expect(groups.map((g) => g.courseName)).toEqual(['Álgebra Lineal', 'Física I', 'Sin curso']);
    expect(groups[0].items.map((item) => item.id)).toEqual(['a3', 'a4']);
    expect(groups[1].archived).toBe(true);
    expect(groups[2].courseId).toBeNull();
  });

  it('groups by week newest-first using completedAt with dueDate fallback and nested courseGroups', () => {
    // 2026-12-26T18:00:00Z es sábado 26 dic en America/Lima (semana 2026-12-21..2026-12-27)
    const now = new Date('2026-12-26T18:00:00Z');
    const activities = [
      makeActivity({
        id: 'curr-1',
        title: 'Entrega actual',
        courseId: 'c-alg',
        completedAt: '2026-12-25T16:00:00Z',
      }),
      makeActivity({
        id: 'curr-2',
        title: 'Sin curso actual',
        courseId: null,
        completedAt: '2026-12-22T14:00:00Z',
      }),
      makeActivity({
        id: 'prev-1',
        title: 'Fallback dueDate',
        courseId: 'c-fis',
        completedAt: null,
        dueDate: '2026-12-16T15:00:00Z',
      }),
      makeActivity({
        id: 'old-1',
        title: 'Entrega antigua',
        courseId: 'c-alg',
        completedAt: '2026-12-03T15:00:00Z',
      }),
    ];

    const weeks = groupCompletedByWeek(activities, COURSE_MAP, 'Sin curso', 'America/Lima', now);
    expect(weeks.map((w) => [w.weekStartKey, w.kind])).toEqual([
      ['2026-12-21', 'current'],
      ['2026-12-14', 'previous'],
      ['2026-11-30', 'other'],
    ]);
    expect(weeks[0].items.map((i) => i.id)).toEqual(['curr-1', 'curr-2']);
    expect(weeks[0].courseGroups.map((cg) => cg.courseName)).toEqual([
      'Álgebra Lineal',
      'Sin curso',
    ]);
    expect(weeks[1].items.map((i) => i.id)).toEqual(['prev-1']);
    expect(weeks[2].items.map((i) => i.id)).toEqual(['old-1']);
  });

  it('converts local date range inputs to inclusive UTC day bounds in America/Lima', () => {
    // America/Lima es UTC-5 todo el año
    const bounds = localDateRangeToUtcBounds('2026-12-10', '2026-12-12', 'America/Lima');
    expect(bounds).toEqual({
      from: '2026-12-10T05:00:00.000Z',
      to: '2026-12-13T04:59:59.999Z',
    });

    expect(localDateRangeToUtcBounds('', '2026-12-12', 'America/Lima')).toEqual({
      to: '2026-12-13T04:59:59.999Z',
    });
    expect(localDateRangeToUtcBounds('2026-12-10', '', 'America/Lima')).toEqual({
      from: '2026-12-10T05:00:00.000Z',
    });
  });
});
