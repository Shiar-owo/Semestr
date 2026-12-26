import * as Sentry from '@sentry/react';
import {
  getAppEnvironment,
  getAppRelease,
  getSentryDsn,
  getSentryTracesSampleRate,
} from '@/lib/env';

const CALENDAR_URL_TOKEN_PATTERN = /(\/(?:api\/v1\/)?calendar\/)([^/?#\s]+?)(\.ics)?(?=[?#\s]|$)/g;

const SENSITIVE_HEADER_NAMES = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
]);

/**
 * Enmascara el token secreto de solo lectura del enlace ICS en URLs o textos de telemetría (RNF-21).
 */
export function sanitizeSensitiveUrl(value: string): string {
  if (!value.includes('/calendar/')) {
    return value;
  }
  return value.replace(
    CALENDAR_URL_TOKEN_PATTERN,
    (_match, prefix: string, _token: string, suffix?: string) =>
      `${prefix}[REDACTED]${suffix ?? ''}`,
  );
}

/**
 * Elimina PII, credenciales y tokens ICS antes de enviar eventos a Sentry (AGENTS.md #8, RNF-21).
 */
export function scrubSentryEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  delete event.user;

  if (event.request) {
    if (typeof event.request.url === 'string') {
      event.request.url = sanitizeSensitiveUrl(event.request.url);
    }
    delete event.request.cookies;
    delete event.request.data;
    delete event.request.query_string;

    if (event.request.headers) {
      const sanitizedHeaders: Record<string, string> = {};
      for (const [key, val] of Object.entries(event.request.headers)) {
        if (!SENSITIVE_HEADER_NAMES.has(key.toLowerCase())) {
          sanitizedHeaders[key] = val;
        }
      }
      event.request.headers = sanitizedHeaders;
    }
  }

  if (event.breadcrumbs) {
    for (const breadcrumb of event.breadcrumbs) {
      if (typeof breadcrumb.message === 'string') {
        breadcrumb.message = sanitizeSensitiveUrl(breadcrumb.message);
      }
      if (breadcrumb.data) {
        for (const field of ['url', 'from', 'to'] as const) {
          const rawValue = breadcrumb.data[field];
          if (typeof rawValue === 'string') {
            breadcrumb.data[field] = sanitizeSensitiveUrl(rawValue);
          }
        }
      }
    }
  }

  return event;
}

export function initWebSentry(): boolean {
  const dsn = getSentryDsn();
  if (!dsn) {
    return false;
  }

  Sentry.init({
    dsn,
    environment: getAppEnvironment(),
    release: getAppRelease(),
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    tracesSampleRate: getSentryTracesSampleRate(),
    beforeSend: (event) => scrubSentryEvent(event),
  });

  return true;
}
