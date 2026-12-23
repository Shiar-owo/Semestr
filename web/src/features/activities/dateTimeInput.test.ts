import { describe, expect, it } from 'vitest';
import {
  dateTimeLocalToUtcIso,
  getDefaultDueDateLocal,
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

  it('returns default due date at 23:59 in user timezone', () => {
    const now = new Date('2026-12-23T02:30:00.000Z'); // 2026-12-22 21:30 in America/Lima
    expect(getDefaultDueDateLocal('America/Lima', now)).toBe('2026-12-22T23:59');
  });
});
