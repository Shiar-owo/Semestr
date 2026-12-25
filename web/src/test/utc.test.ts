import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DATE_FORMAT,
  DEFAULT_TIMEZONE,
  formatDateOnlyInTimeZone,
  formatUtcInTimeZone,
  getLocalDateKey,
  isActivityOverdue,
  normalizeActivityStatus,
  resolveDateFormat,
} from '@/lib/date/utc';

describe('UTC & RN-04 rules', () => {
  it('treats unknown future statuses (e.g. EN_PROGRESO) as PENDIENTE', () => {
    expect(normalizeActivityStatus('EN_PROGRESO')).toBe('PENDIENTE');
    expect(normalizeActivityStatus('COMPLETADA')).toBe('COMPLETADA');
  });

  it('marks pending activity as overdue after dueDate', () => {
    const now = new Date('2026-12-14T15:00:00Z');
    expect(
      isActivityOverdue(
        {
          status: 'PENDIENTE',
          dueDate: '2026-12-14T14:00:00Z',
          allDay: false,
        },
        now,
        DEFAULT_TIMEZONE,
      ),
    ).toBe(true);
  });

  it('uses endDate instead of dueDate when present (CA-08)', () => {
    const now = new Date('2026-12-14T16:30:00Z'); // 11:30 America/Lima
    expect(
      isActivityOverdue(
        {
          status: 'PENDIENTE',
          dueDate: '2026-12-14T15:00:00Z', // 10:00 Lima
          endDate: '2026-12-14T17:00:00Z', // 12:00 Lima
          allDay: false,
        },
        now,
        DEFAULT_TIMEZONE,
      ),
    ).toBe(false);
  });

  it('keeps all-day activity non-overdue until the local day ends in America/Lima', () => {
    // 2026-12-15T04:59:00Z es 2026-12-14 23:59 en America/Lima (UTC-5)
    const beforeLocalMidnight = new Date('2026-12-15T04:59:00Z');
    // 2026-12-15T05:01:00Z es 2026-12-15 00:01 en America/Lima
    const afterLocalMidnight = new Date('2026-12-15T05:01:00Z');

    const allDayTask = {
      status: 'PENDIENTE',
      dueDate: '2026-12-14T05:00:00Z',
      allDay: true,
    };

    expect(getLocalDateKey(beforeLocalMidnight.toISOString(), DEFAULT_TIMEZONE)).toBe('2026-12-14');
    expect(isActivityOverdue(allDayTask, beforeLocalMidnight, DEFAULT_TIMEZONE)).toBe(false);
    expect(isActivityOverdue(allDayTask, afterLocalMidnight, DEFAULT_TIMEZONE)).toBe(true);
  });

  it('never marks completed activities as overdue', () => {
    const now = new Date('2026-12-20T12:00:00Z');
    expect(
      isActivityOverdue(
        {
          status: 'COMPLETADA',
          dueDate: '2026-12-10T12:00:00Z',
          allDay: false,
        },
        now,
        DEFAULT_TIMEZONE,
      ),
    ).toBe(false);
  });

  it('formats dates with weekday by default and supports all configurable user formats', () => {
    // 2026-12-26T04:59:00Z = Viernes 25 dic 2026, 23:59 en America/Lima
    const iso = '2026-12-26T04:59:00Z';

    expect(resolveDateFormat(undefined)).toBe(DEFAULT_DATE_FORMAT);
    expect(resolveDateFormat('UNKNOWN')).toBe('WEEKDAY_LONG');

    expect(formatUtcInTimeZone(iso, DEFAULT_TIMEZONE)).toMatch(/^Viernes,.*25.*2026.*23:59$/);
    expect(formatDateOnlyInTimeZone(iso, DEFAULT_TIMEZONE, 'WEEKDAY_SHORT')).toMatch(/^Vie,.*25.*2026$/);
    expect(formatDateOnlyInTimeZone(iso, DEFAULT_TIMEZONE, 'MEDIUM')).toMatch(/^25.*2026$/);
    expect(formatDateOnlyInTimeZone(iso, DEFAULT_TIMEZONE, 'SHORT')).toBe('25/12/2026');
    expect(formatDateOnlyInTimeZone(iso, DEFAULT_TIMEZONE, 'ISO')).toBe('2026-12-25');
    expect(formatUtcInTimeZone(iso, DEFAULT_TIMEZONE, 'ISO')).toBe('2026-12-25, 23:59');
  });
});
