import createClient, { type Middleware } from 'openapi-fetch';
import { getApiBaseUrl } from '@/lib/env';
import type { paths } from './schema';
import type { ApiErrorResponse } from './types';

type TokenProvider = () => string | null;
type RefreshSessionHandler = () => Promise<string | null>;
type UnauthorizedHandler = () => void;

const RETRY_HEADER = 'X-Semestr-Retry';
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'];

let tokenProvider: TokenProvider = () => null;
let refreshSessionHandler: RefreshSessionHandler | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;
let inFlightRefresh: Promise<string | null> | null = null;

export function setAccessTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

export function setRefreshSessionHandler(handler: RefreshSessionHandler | null): void {
  refreshSessionHandler = handler;
}

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function isPublicAuthRequest(url: string): boolean {
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

async function runSharedRefresh(): Promise<string | null> {
  if (!refreshSessionHandler) {
    return null;
  }
  if (!inFlightRefresh) {
    inFlightRefresh = refreshSessionHandler().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (!isPublicAuthRequest(request.url)) {
      const token = tokenProvider();
      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`);
      }
    }
    return request;
  },
  async onResponse({ request, response }) {
    if (
      response.status !== 401 ||
      isPublicAuthRequest(request.url) ||
      request.headers.get(RETRY_HEADER) === '1'
    ) {
      return response;
    }

    const newAccessToken = await runSharedRefresh();
    if (!newAccessToken) {
      unauthorizedHandler?.();
      return response;
    }

    const retriedRequest = new Request(request, {
      headers: new Headers(request.headers),
    });
    retriedRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
    retriedRequest.headers.set(RETRY_HEADER, '1');

    const retriedResponse = await fetch(retriedRequest);
    if (retriedResponse.status === 401) {
      unauthorizedHandler?.();
    }
    return retriedResponse;
  },
};

export const apiClient = createClient<paths>({
  baseUrl: getApiBaseUrl(),
  fetch: (request) => globalThis.fetch(request),
});

apiClient.use(authMiddleware);

export function parseApiError(error: unknown, fallbackMessage: string): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const candidate = error as Partial<ApiErrorResponse>;
    if (typeof candidate.message === 'string' && candidate.message.trim().length > 0) {
      return candidate.message;
    }
  }
  return fallbackMessage;
}
