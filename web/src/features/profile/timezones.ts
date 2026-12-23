export const FALLBACK_TIMEZONES = [
  'America/Lima',
  'America/Bogota',
  'America/Mexico_City',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/New_York',
  'Europe/Madrid',
  'UTC',
] as const;

type IntlWithSupportedValuesOf = typeof Intl & {
  supportedValuesOf?: (key: string) => string[];
};

export function getSupportedTimezones(current?: string): string[] {
  const intl = Intl as IntlWithSupportedValuesOf;
  const rawList =
    typeof intl.supportedValuesOf === 'function'
      ? intl.supportedValuesOf('timeZone')
      : [...FALLBACK_TIMEZONES];

  const unique = new Set<string>(rawList);
  if (current && current.trim().length > 0) {
    unique.add(current.trim());
  }

  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Lima';
  } catch {
    return 'America/Lima';
  }
}
