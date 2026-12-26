import { describe, expect, it } from 'vitest';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import {
  addDaysToDateKey,
  computeQueryRangeFromVisibleDates,
  getActivitiesForLocalDay,
  mapActivityToCalendarEvent,
  NEUTRAL_ACTIVITY_COLOR,
} from './calendarEvents';

const BASE_COURSE: CourseDto = {
  id: 'course-1',
  name: 'Cálculo II',
  color: '#2563EB',
  archived: false,
};

function makeActivity(overrides: Partial<ActivityDto>): ActivityDto {
  return {
    id: 'act-1',
    title: 'Entrega base',
    type: 'TAREA',
    priority: 'MEDIA',
    status: 'PENDIENTE',
    dueDate: '2026-12-20T15:00:00Z',
    allDay: false,
    ...overrides,
  };
}

describe('calendarEvents utilities', () => {
  it('subtracts 1ms from FullCalendar exclusive end boundary in computeQueryRangeFromVisibleDates', () => {
    const start = new Date('2026-12-01T00:00:00.000Z');
    const end = new Date('2027-01-01T00:00:00.000Z');

    const result = computeQueryRangeFromVisibleDates(start, end);

    expect(result.from).toBe('2026-12-01T00:00:00.000Z');
    expect(result.to).toBe('2026-12-31T23:59:59.999Z');
  });

  it('adds days purely on YYYY-MM-DD keys across month and leap-year boundaries', () => {
    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDateKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysToDateKey('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('maps timed activity with course color and preserves endDate duration (CA-08, VIS-03)', () => {
    const activity = makeActivity({
      courseId: 'course-1',
      dueDate: '2026-12-20T15:00:00Z',
      endDate: '2026-12-20T17:00:00Z',
      overdue: false,
    });

    const event = mapActivityToCalendarEvent(
      activity,
      BASE_COURSE,
      'America/Lima',
      new Date('2026-12-19T12:00:00Z'),
    );

    expect(event.allDay).toBe(false);
    expect(event.start).toBe('2026-12-20T15:00:00Z');
    expect(event.end).toBe('2026-12-20T17:00:00Z');
    expect(event.color).toBe('#2563EB');
    expect(event.contrastColor).toBe('#FFFFFF');
    expect(event.className).toBe('semestr-cal-event');
  });

  it('uses neutral color when no course is assigned and tags overdue events', () => {
    const activity = makeActivity({
      courseId: null,
      dueDate: '2026-12-10T15:00:00Z',
      overdue: true,
    });

    const event = mapActivityToCalendarEvent(
      activity,
      undefined,
      'America/Lima',
      new Date('2026-12-20T12:00:00Z'),
    );

    expect(event.color).toBe(NEUTRAL_ACTIVITY_COLOR);
    expect(event.className).toContain('semestr-cal-event--overdue');
    expect(event.extendedProps.isOverdue).toBe(true);
  });

  it('maps single-day and multi-day allDay activities using user timezone with exclusive +1 day end', () => {
    // 2026-12-21T04:00:00Z is 2026-12-20 23:00 in America/Lima
    const single = makeActivity({
      id: 'all-1',
      dueDate: '2026-12-21T04:00:00Z',
      allDay: true,
    });
    const singleEvent = mapActivityToCalendarEvent(
      single,
      BASE_COURSE,
      'America/Lima',
      new Date('2026-12-19T12:00:00Z'),
    );
    expect(singleEvent.allDay).toBe(true);
    expect(singleEvent.start).toBe('2026-12-20');
    expect(singleEvent.end).toBe('2026-12-21');

    const multi = makeActivity({
      id: 'all-2',
      dueDate: '2026-12-20T05:00:00Z',
      endDate: '2026-12-22T05:00:00Z',
      allDay: true,
    });
    const multiEvent = mapActivityToCalendarEvent(
      multi,
      BASE_COURSE,
      'America/Lima',
      new Date('2026-12-19T12:00:00Z'),
    );
    expect(multiEvent.start).toBe('2026-12-20');
    expect(multiEvent.end).toBe('2026-12-23');
  });

  it('filters completed class and sorts day activities (pending first, then completed)', () => {
    const completed = makeActivity({
      id: 'done-1',
      dueDate: '2026-12-20T13:00:00Z',
      status: 'COMPLETADA',
    });
    const pendingLate = makeActivity({
      id: 'pend-late',
      dueDate: '2026-12-20T22:00:00Z',
      status: 'PENDIENTE',
    });
    const pendingSpanning = makeActivity({
      id: 'pend-span',
      dueDate: '2026-12-19T15:00:00Z',
      endDate: '2026-12-21T15:00:00Z',
      status: 'PENDIENTE',
    });
    const otherDay = makeActivity({
      id: 'other',
      dueDate: '2026-12-22T15:00:00Z',
      status: 'PENDIENTE',
    });

    const limaDay = getActivitiesForLocalDay(
      [completed, pendingLate, pendingSpanning, otherDay],
      '2026-12-20',
      'America/Lima',
    );
    expect(limaDay.map((a) => a.id)).toEqual(['pend-span', 'pend-late', 'done-1']);

    const doneEvent = mapActivityToCalendarEvent(
      completed,
      BASE_COURSE,
      'America/Lima',
      new Date('2026-12-25T12:00:00Z'),
    );
    expect(doneEvent.className).toContain('semestr-cal-event--completed');
    expect(doneEvent.color).toBe('#2563EB');
  });
});
