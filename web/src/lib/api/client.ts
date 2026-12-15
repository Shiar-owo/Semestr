import createClient, { type Middleware } from 'openapi-fetch';
import { getApiBaseUrl } from '@/lib/env';
import type { paths } from './schema';
import type { ApiErrorResponse } from './types';

type TokenProvider = () => string | null;

let tokenProvider: TokenProvider = () => null;

export function setAccessTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = tokenProvider();
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  },
};

export const apiClient = createClient<paths>({
  baseUrl: getApiBaseUrl(),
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
