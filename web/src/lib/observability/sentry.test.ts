import type { ErrorEvent } from '@sentry/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initWebSentry, sanitizeSensitiveUrl, scrubSentryEvent } from './sentry';

describe('web sentry observability (SMTR-118, RNF-21)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('masks ICS tokens in relative paths and full URLs', () => {
    expect(
      sanitizeSensitiveUrl('https://semestr-anmb.onrender.com/api/v1/calendar/abc123.ics?v=1'),
    ).toBe('https://semestr-anmb.onrender.com/api/v1/calendar/[REDACTED].ics?v=1');
    expect(sanitizeSensitiveUrl('/api/v1/calendar/secret-tok')).toBe(
      '/api/v1/calendar/[REDACTED]',
    );
    expect(sanitizeSensitiveUrl('/calendar/secret-tok.ics')).toBe('/calendar/[REDACTED].ics');
    expect(sanitizeSensitiveUrl('https://semestr.app/agenda')).toBe('https://semestr.app/agenda');
  });

  it('strips user PII, sensitive headers/body, and scrubs ICS tokens from requests and breadcrumbs', () => {
    const event = {
      user: { id: 'u-1', email: 'lucia@universidad.edu.pe', ip_address: '198.51.100.1' },
      request: {
        url: 'https://semestr-anmb.onrender.com/api/v1/calendar/super-secret.ics?foo=bar',
        query_string: 'foo=bar',
        cookies: 'sid=123',
        data: { password: 'plain-password' },
        headers: {
          Authorization: 'Bearer secret-jwt',
          Cookie: 'sid=123',
          'X-Api-Key': 'key',
          Accept: 'application/json',
        },
      },
      breadcrumbs: [
        {
          message: 'GET /api/v1/calendar/super-secret.ics failed',
          data: {
            url: 'https://semestr-anmb.onrender.com/api/v1/calendar/super-secret.ics',
            from: '/api/v1/calendar/super-secret.ics',
            to: '/profile',
          },
        },
      ],
    } as unknown as ErrorEvent;

    const scrubbed = scrubSentryEvent(event);

    expect(scrubbed.user).toBeUndefined();
    expect(scrubbed.request?.url).toBe(
      'https://semestr-anmb.onrender.com/api/v1/calendar/[REDACTED].ics?foo=bar',
    );
    expect(scrubbed.request?.query_string).toBeUndefined();
    expect(scrubbed.request?.cookies).toBeUndefined();
    expect(scrubbed.request?.data).toBeUndefined();
    expect(scrubbed.request?.headers).toEqual({ Accept: 'application/json' });
    expect(scrubbed.breadcrumbs?.[0].message).toBe('GET /api/v1/calendar/[REDACTED].ics failed');
    expect(scrubbed.breadcrumbs?.[0].data?.url).toBe(
      'https://semestr-anmb.onrender.com/api/v1/calendar/[REDACTED].ics',
    );
    expect(scrubbed.breadcrumbs?.[0].data?.from).toBe('/api/v1/calendar/[REDACTED].ics');
    expect(scrubbed.breadcrumbs?.[0].data?.to).toBe('/profile');
  });

  it('stays disabled when VITE_SENTRY_DSN is not configured', () => {
    vi.stubEnv('VITE_SENTRY_DSN', '');
    expect(initWebSentry()).toBe(false);
  });
});
