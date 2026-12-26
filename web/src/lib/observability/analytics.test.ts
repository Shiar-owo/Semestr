import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initUmamiAnalytics, trackEvent } from './analytics';

const ORIGINAL_DNT = Object.getOwnPropertyDescriptor(window.navigator, 'doNotTrack');

function setDoNotTrack(value: string | null) {
  Object.defineProperty(window.navigator, 'doNotTrack', {
    configurable: true,
    get: () => value,
  });
}

describe('Umami privacy-friendly analytics (SMTR-118)', () => {
  beforeEach(() => {
    document.querySelectorAll('script[data-semestr-umami="true"]').forEach((el) => el.remove());
    delete window.umami;
    setDoNotTrack('0');
  });

  afterEach(() => {
    document.querySelectorAll('script[data-semestr-umami="true"]').forEach((el) => el.remove());
    delete window.umami;
    vi.unstubAllEnvs();
    if (ORIGINAL_DNT) {
      Object.defineProperty(window.navigator, 'doNotTrack', ORIGINAL_DNT);
    } else {
      Reflect.deleteProperty(window.navigator, 'doNotTrack');
    }
  });

  it('does not inject script when Umami env vars are absent', () => {
    vi.stubEnv('VITE_UMAMI_SCRIPT_URL', '');
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', '');

    expect(initUmamiAnalytics()).toBe(false);
    expect(document.querySelector('script[data-semestr-umami="true"]')).toBeNull();
  });

  it('respects browser Do Not Track preference', () => {
    vi.stubEnv('VITE_UMAMI_SCRIPT_URL', 'https://cloud.umami.is/script.js');
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', 'site-uuid-123');
    setDoNotTrack('1');

    expect(initUmamiAnalytics()).toBe(false);
    expect(document.querySelector('script[data-semestr-umami="true"]')).toBeNull();
  });

  it('injects Umami script idempotently with websiteId and optional domains', () => {
    vi.stubEnv('VITE_UMAMI_SCRIPT_URL', 'https://cloud.umami.is/script.js');
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', 'site-uuid-123');
    vi.stubEnv('VITE_UMAMI_DOMAINS', 'semestr.app');

    expect(initUmamiAnalytics()).toBe(true);
    expect(initUmamiAnalytics()).toBe(false);

    const scripts = document.querySelectorAll('script[data-semestr-umami="true"]');
    expect(scripts).toHaveLength(1);
    const script = scripts[0] as HTMLScriptElement;
    expect(script.defer).toBe(true);
    expect(script.src).toBe('https://cloud.umami.is/script.js');
    expect(script.dataset.websiteId).toBe('site-uuid-123');
    expect(script.dataset.domains).toBe('semestr.app');
  });

  it('tracks events safely and never throws if Umami is missing or fails', () => {
    expect(() => trackEvent('activity_created', { mode: 'quick', allDay: false })).not.toThrow();

    const track = vi.fn();
    window.umami = { track };
    trackEvent('course_created');
    trackEvent('activity_created', { mode: 'full', allDay: true });
    expect(track).toHaveBeenCalledWith('course_created');
    expect(track).toHaveBeenCalledWith('activity_created', { mode: 'full', allDay: true });

    window.umami = {
      track: () => {
        throw new Error('blocked by extension');
      },
    };
    expect(() => trackEvent('offline_mode_entered')).not.toThrow();
  });
});
