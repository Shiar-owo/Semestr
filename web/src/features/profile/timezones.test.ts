import { afterEach, describe, expect, it, vi } from 'vitest';
import { FALLBACK_TIMEZONES, getSupportedTimezones } from './timezones';

describe('timezones helper', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('always includes the provided current timezone', () => {
    const list = getSupportedTimezones('Custom/Zone');
    expect(list).toContain('Custom/Zone');
    expect(list).toContain('America/Lima');
  });

  it('falls back to default list when Intl.supportedValuesOf is unavailable', () => {
    const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
    const original = intl.supportedValuesOf;
    intl.supportedValuesOf = undefined;

    try {
      const list = getSupportedTimezones('America/Lima');
      expect(list.length).toBe(FALLBACK_TIMEZONES.length);
      for (const tz of FALLBACK_TIMEZONES) {
        expect(list).toContain(tz);
      }
    } finally {
      intl.supportedValuesOf = original;
    }
  });
});
