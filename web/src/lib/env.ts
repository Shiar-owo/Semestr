export const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';

export interface UmamiConfig {
  scriptUrl: string;
  websiteId: string;
  domains?: string;
}

function readOptionalEnv(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getApiBaseUrl(): string {
  const configured = readOptionalEnv(import.meta.env.VITE_API_BASE_URL);
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

export function getAppEnvironment(): string {
  return readOptionalEnv(import.meta.env.VITE_APP_ENV) ?? import.meta.env.MODE ?? 'development';
}

export function getAppRelease(): string | undefined {
  return readOptionalEnv(import.meta.env.VITE_APP_RELEASE) ?? undefined;
}

export function getSentryDsn(): string | null {
  return readOptionalEnv(import.meta.env.VITE_SENTRY_DSN);
}

export function getSentryTracesSampleRate(): number {
  const raw = readOptionalEnv(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE);
  if (!raw) {
    return 0;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    return 0;
  }
  return parsed;
}

export function getUmamiConfig(): UmamiConfig | null {
  const scriptUrl = readOptionalEnv(import.meta.env.VITE_UMAMI_SCRIPT_URL);
  const websiteId = readOptionalEnv(import.meta.env.VITE_UMAMI_WEBSITE_ID);
  if (!scriptUrl || !websiteId) {
    return null;
  }
  if (!scriptUrl.startsWith('http://') && !scriptUrl.startsWith('https://')) {
    return null;
  }
  const domains = readOptionalEnv(import.meta.env.VITE_UMAMI_DOMAINS) ?? undefined;
  return { scriptUrl, websiteId, domains };
}

/**
 * Construye la URL absoluta del feed ICS privado a partir del `feedPath` retornado por la API.
 */
export function buildCalendarFeedUrl(feedPath: string): string {
  const normalizedPath = feedPath.startsWith('/') ? feedPath : `/${feedPath}`;
  const baseUrl = getApiBaseUrl();
  try {
    return `${new URL(baseUrl).origin}${normalizedPath}`;
  } catch {
    const fallbackOrigin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8080';
    return `${fallbackOrigin}${normalizedPath}`;
  }
}
