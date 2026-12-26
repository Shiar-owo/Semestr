export const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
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
