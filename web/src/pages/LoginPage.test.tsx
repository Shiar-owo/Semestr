import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { AuthProvider } from '@/features/auth/AuthContext';
import { apiClient } from '@/lib/api/client';

function renderLoginPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: ['/login'],
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={memoryRouter} />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('LoginPage (AUT-02)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders Spanish login form and validates required fields', async () => {
    const postSpy = vi.spyOn(apiClient, 'POST');
    const user = userEvent.setup();
    renderLoginPage();

    expect(screen.getByRole('heading', { name: 'Iniciar sesión en Semestr' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByText('El correo es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('submits credentials, stores session and navigates to Today page', async () => {
    vi.spyOn(apiClient, 'GET').mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            timezone: 'America/Lima',
            date: '2026-12-26',
            weekStart: '2026-12-21T05:00:00Z',
            weekEnd: '2026-12-28T05:00:00Z',
            summary: { pendingCount: 0, todayCount: 0, overdueCount: 0, completedThisWeekCount: 0 },
            overdue: [],
            today: [],
          },
          response: new Response(null, { status: 200 }),
        } as never);
      }
      return Promise.resolve({ data: [], response: new Response(null, { status: 200 }) } as never);
    });
    const postSpy = vi.spyOn(apiClient, 'POST').mockResolvedValue({
      data: {
        accessToken: 'jwt-token-123',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        refreshToken: 'refresh-token-123',
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Lucía Paredes',
          email: 'lucia@universidad.edu.pe',
          timezone: 'America/Lima',
          educationLevel: null,
          defaultReminderMinutes: null,
        },
      },
      response: new Response(null, { status: 200 }),
    } as never);

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Correo electrónico'), 'lucia@universidad.edu.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/login', {
        body: {
          email: 'lucia@universidad.edu.pe',
          password: 'ClaveSegura123',
        },
      });
    });

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
    expect(window.localStorage.getItem('semestr.auth.session')).toContain('jwt-token-123');
  });

  it('displays last-attempt warning on 401 with X-RateLimit-Remaining: 1 and live countdown on 429', async () => {
    vi.spyOn(apiClient, 'POST')
      .mockResolvedValueOnce({
        error: {
          timestamp: '2026-12-21T17:00:00Z',
          status: 401,
          error: 'UNAUTHORIZED',
          message: 'Correo o contraseña incorrectos. Te queda 1 intento antes del bloqueo temporal',
          path: '/api/v1/auth/login',
        },
        response: new Response(null, {
          status: 401,
          headers: { 'X-RateLimit-Remaining': '1' },
        }),
      } as never)
      .mockResolvedValueOnce({
        error: {
          timestamp: '2026-12-21T17:00:00Z',
          status: 429,
          error: 'TOO_MANY_REQUESTS',
          message: 'Demasiados intentos fallidos de inicio de sesión. Inténtalo nuevamente en 2 minutos',
          path: '/api/v1/auth/login',
        },
        response: new Response(null, {
          status: 429,
          headers: { 'Retry-After': '90' },
        }),
      } as never);

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Correo electrónico'), 'lucia@universidad.edu.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveIncorrecta');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(
      await screen.findByText('Atención: te queda 1 intento antes del bloqueo temporal.'),
    ).toBeInTheDocument();

    vi.useFakeTimers({ shouldAdvanceTime: true });
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(
      await screen.findByText(
        'Demasiados intentos fallidos. Podrás volver a intentarlo en 01:30.',
      ),
    ).toBeInTheDocument();
    const blockedButton = screen.getByRole('button', { name: 'Bloqueado (01:30)' });
    expect(blockedButton).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('button', { name: 'Bloqueado (01:29)' })).toBeDisabled();
  });
});
