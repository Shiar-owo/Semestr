import { getUmamiConfig } from '@/lib/env';

export type AnalyticsEventName =
  | 'auth_register_completed'
  | 'auth_login_completed'
  | 'course_created'
  | 'activity_created'
  | 'activity_completed'
  | 'calendar_view_changed'
  | 'ics_link_generated'
  | 'ics_link_revoked'
  | 'offline_mode_entered';

export type AnalyticsEventProps = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: {
      track: (eventName?: string, eventData?: AnalyticsEventProps) => void;
    };
  }
}

const UMAMI_SCRIPT_SELECTOR = 'script[data-semestr-umami="true"]';

/**
 * Inyecta el script de Umami de forma opt-in y respetando Do Not Track (sin cookies ni PII).
 */
export function initUmamiAnalytics(): boolean {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const config = getUmamiConfig();
  if (!config) {
    return false;
  }
  if (navigator.doNotTrack === '1') {
    return false;
  }
  if (document.querySelector(UMAMI_SCRIPT_SELECTOR)) {
    return false;
  }

  const script = document.createElement('script');
  script.defer = true;
  script.src = config.scriptUrl;
  script.dataset.websiteId = config.websiteId;
  script.dataset.semestrUmami = 'true';
  if (config.domains) {
    script.dataset.domains = config.domains;
  }
  document.head.appendChild(script);
  return true;
}

/**
 * Emite un evento de producto anónimo hacia Umami si está disponible. Nunca lanza errores.
 */
export function trackEvent(eventName: AnalyticsEventName, props?: AnalyticsEventProps): void {
  try {
    if (typeof window === 'undefined' || typeof window.umami?.track !== 'function') {
      return;
    }
    if (props) {
      window.umami.track(eventName, props);
    } else {
      window.umami.track(eventName);
    }
  } catch {
    // Nunca interrumpir flujos de usuario por fallos de telemetría.
  }
}
