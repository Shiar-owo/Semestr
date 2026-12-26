import { describe, expect, it } from 'vitest';
import {
  buildActivityPayload,
  dateInputToUtcIso,
  dateTimeLocalToUtcIso,
  formatActivitySchedule,
  formatLocalDatePreview,
  formatLocalDateTimePreview,
  getDefaultDueDateLocal,
  utcIsoToDateInput,
  utcIsoToDateTimeLocal,
} from './dateTimeInput';

describe('dateTimeInput', () => {
  it('converts UTC ISO to America/Lima local datetime input value', () => {
    expect(utcIsoToDateTimeLocal('2026-12-31T04:59:00.000Z', 'America/Lima')).toBe(
      '2026-12-30T23:59',
    );
  });

  it('converts America/Lima local datetime input value to UTC ISO', () => {
    expect(dateTimeLocalToUtcIso('2026-12-30T23:59', 'America/Lima')).toBe(
      '2026-12-31T04:59:00.000Z',
    );
  });

  it('converts date-only inputs in America/Lima', () => {
    expect(utcIsoToDateInput('2026-12-15T04:59:00.000Z', 'America/Lima')).toBe('2026-12-14');
    expect(dateInputToUtcIso('2026-12-14', 'America/Lima')).toBe('2026-12-14T05:00:00.000Z');
  });

  it('returns default due date at 23:59 in user timezone', () => {
    const now = new Date('2026-12-23T02:30:00.000Z'); // 2026-12-22 21:30 in America/Lima
    expect(getDefaultDueDateLocal('America/Lima', now)).toBe('2026-12-22T23:59');
  });

  it('formats all-day and same-day range schedules respecting user dateFormat', () => {
    // 2026-12-14 es lunes en America/Lima
    const allDayLabel = formatActivitySchedule(
      { dueDate: '2026-12-14T05:00:00Z', endDate: null, allDay: true },
      'America/Lima',
      'Todo el día',
    );
    expect(allDayLabel).toContain('Lunes');
    expect(allDayLabel).toContain('Todo el día');
    expect(allDayLabel).toContain('14');

    const rangeLabel = formatActivitySchedule(
      {
        dueDate: '2026-12-14T15:00:00Z', // 10:00 Lima
        endDate: '2026-12-14T17:00:00Z', // 12:00 Lima
        allDay: false,
      },
      'America/Lima',
      'Todo el día',
      'SHORT',
    );
    expect(rangeLabel).toBe('14/12/2026, 10:00–12:00');

    const isoSingleLabel = formatActivitySchedule(
      {
        dueDate: '2026-12-14T15:00:00Z',
        endDate: null,
        allDay: false,
      },
      'America/Lima',
      'Todo el día',
      'ISO',
    );
    expect(isoSingleLabel).toBe('2026-12-14, 10:00');
  });

  it('formats live local date/datetime previews honoring user dateFormat', () => {
    expect(formatLocalDateTimePreview('2026-12-14T23:59', 'America/Lima', 'WEEKDAY_LONG')).toMatch(
      /^Lunes,.*14.*2026.*23:59$/,
    );
    expect(formatLocalDateTimePreview('2026-12-14T23:59', 'America/Lima', 'SHORT')).toBe(
      '14/12/2026, 23:59',
    );
    expect(formatLocalDatePreview('2026-12-14', 'America/Lima', 'ISO')).toBe('2026-12-14');
    expect(formatLocalDateTimePreview('invalid', 'America/Lima', 'WEEKDAY_LONG')).toBeNull();
    expect(formatLocalDatePreview('', 'America/Lima', 'WEEKDAY_LONG')).toBeNull();
  });

  it('builds payload clearing endDate when allDay is enabled', () => {
    const payload = buildActivityPayload(
      {
        title: 'Entrega',
        allDay: true,
        dueDateLocal: '2026-12-14T10:00',
        dueDateOnly: '2026-12-14',
        endDateLocal: '2026-12-14T12:00',
        courseId: '',
        type: 'TAREA',
        priority: 'MEDIA',
        remindBeforeMinutes: '',
        description: '',
      },
      'America/Lima',
    );
    expect(payload.allDay).toBe(true);
    expect(payload.dueDate).toBe('2026-12-14T05:00:00.000Z');
    expect(payload.endDate).toBeNull();
  });
});
