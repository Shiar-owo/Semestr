import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  apiClient,
  OFFLINE_MUTATION_ERROR_MESSAGE,
  setAccessTokenProvider,
  setRefreshSessionHandler,
  setUnauthorizedHandler,
} from './client';

const ORIGINAL_ON_LINE_DESCRIPTOR = Object.getOwnPropertyDescriptor(
  window.navigator,
  'onLine',
);

function setNavigatorOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => value,
  });
}

describe('apiClient auto-refresh interceptor', () => {
  afterEach(() => {
    setAccessTokenProvider(() => null);
    setRefreshSessionHandler(null);
    setUnauthorizedHandler(null);
    if (ORIGINAL_ON_LINE_DESCRIPTOR) {
      Object.defineProperty(window.navigator, 'onLine', ORIGINAL_ON_LINE_DESCRIPTOR);
    } else {
      Reflect.deleteProperty(window.navigator, 'onLine');
    }
    vi.restoreAllMocks();
  });

  it('refreshes token on 401 and retries original request with new Bearer token', async () => {
    setAccessTokenProvider(() => 'expired-token');
    const refreshHandler = vi.fn().mockResolvedValue('fresh-token');
    const unauthorizedHandler = vi.fn();
    setRefreshSessionHandler(refreshHandler);
    setUnauthorizedHandler(unauthorizedHandler);

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: '11111111-1111-1111-1111-111111111111',
            name: 'Lucía',
            email: 'lucia@universidad.edu.pe',
            timezone: 'America/Lima',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const { data, response } = await apiClient.GET('/users/me');

    expect(response.status).toBe(200);
    expect(data?.email).toBe('lucia@universidad.edu.pe');
    expect(refreshHandler).toHaveBeenCalledTimes(1);
    expect(unauthorizedHandler).not.toHaveBeenCalled();

    const retriedRequest = fetchSpy.mock.calls[1][0] as Request;
    expect(retriedRequest.headers.get('Authorization')).toBe('Bearer fresh-token');
    expect(retriedRequest.headers.get('X-Semestr-Retry')).toBe('1');
  });

  it('invokes unauthorizedHandler when refresh fails', async () => {
    setAccessTokenProvider(() => 'expired-token');
    const refreshHandler = vi.fn().mockResolvedValue(null);
    const unauthorizedHandler = vi.fn();
    setRefreshSessionHandler(refreshHandler);
    setUnauthorizedHandler(unauthorizedHandler);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 401 }));

    const { response } = await apiClient.GET('/users/me');

    expect(response.status).toBe(401);
    expect(refreshHandler).toHaveBeenCalledTimes(1);
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1);
  });

  it('does not attempt refresh on /auth/login 401 responses', async () => {
    const refreshHandler = vi.fn().mockResolvedValue('fresh-token');
    setRefreshSessionHandler(refreshHandler);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Credenciales inválidas' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const { response } = await apiClient.POST('/auth/login', {
      body: { email: 'a@b.com', password: 'wrong' },
    });

    expect(response.status).toBe(401);
    expect(refreshHandler).not.toHaveBeenCalled();
  });

  it('blocks non-auth mutations when browser is offline without invoking fetch', async () => {
    setNavigatorOnline(false);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const { error, response } = await apiClient.POST('/activities', {
      body: {
        title: 'Tarea sin red',
        dueDate: '2026-12-30T23:59:00Z',
      },
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(response.status).toBe(503);
    expect(error).toMatchObject({
      status: 503,
      error: 'OFFLINE_READ_ONLY',
      message: OFFLINE_MUTATION_ERROR_MESSAGE,
    });
  });

  it('does not trigger refresh or unauthorizedHandler on 401 while offline', async () => {
    setNavigatorOnline(false);
    setAccessTokenProvider(() => 'expired-token');
    const refreshHandler = vi.fn().mockResolvedValue('fresh-token');
    const unauthorizedHandler = vi.fn();
    setRefreshSessionHandler(refreshHandler);
    setUnauthorizedHandler(unauthorizedHandler);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 401 }));

    const { response } = await apiClient.GET('/users/me');

    expect(response.status).toBe(401);
    expect(refreshHandler).not.toHaveBeenCalled();
    expect(unauthorizedHandler).not.toHaveBeenCalled();
  });
});
