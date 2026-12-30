import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { AuthProvider } from '@/features/auth/AuthContext';
import { apiClient } from '@/lib/api/client';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

describe('AppShell & i18n navigation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(apiClient, 'GET').mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            timezone: 'America/Lima',
            date: '2026-12-26',
            weekStart: '2026-12-21T05:00:00Z',
            weekEnd: '2026-12-28T05:00:00Z',
            summary: {
              pendingCount: 0,
              todayCount: 0,
              overdueCount: 0,
              completedThisWeekCount: 0,
            },
            overdue: [],
            today: [],
          },
          response: new Response(null, { status: 200 }),
        } as never);
      }
      if (path === '/courses') {
        return Promise.resolve({
          data: [],
          response: new Response(null, { status: 200 }),
        } as never);
      }
      return Promise.resolve({
        data: { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 },
        response: new Response(null, { status: 200 }),
      } as never);
    });
  });

  it('renders public LandingPage at / for unauthenticated visitors (CA-15)', async () => {
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/'],
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Tu semestre entero/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión en Semestr' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Iniciar sesión' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Crear cuenta gratis' }).length).toBeGreaterThan(0);
  });

  it('redirects unauthenticated users on protected routes (/agenda) to /login (CA-15)', async () => {
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/agenda'],
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión en Semestr' }),
    ).toBeInTheDocument();
  });

  it('renders Spanish navigation for authenticated users, switches views and logs out', async () => {
    window.localStorage.setItem(
      'semestr.auth.session',
      JSON.stringify({
        accessToken: 'jwt-123',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        refreshToken: 'refresh-123',
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Lucía Paredes',
          email: 'lucia@universidad.edu.pe',
          timezone: 'America/Lima',
          educationLevel: null,
          defaultReminderMinutes: null,
        },
      }),
    );
    const postSpy = vi.spyOn(apiClient, 'POST').mockResolvedValue({
      response: new Response(null, { status: 204 }),
    } as never);

    const user = userEvent.setup();
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/'],
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuevo curso' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva actividad' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Completadas' })).not.toBeInTheDocument();

    const agendaLinks = screen.getAllByRole('link', { name: 'Agenda' });
    await user.click(agendaLinks[0]);

    expect(screen.getByRole('heading', { name: 'Agenda' })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Buscar por título o descripción...'),
    ).toBeInTheDocument();

    const logoutButtons = screen.getAllByRole('button', { name: 'Cerrar sesión' });
    await user.click(logoutButtons[0]);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/logout', {
        body: { refreshToken: 'refresh-123' },
      });
    });

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión en Semestr' }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('semestr.auth.session')).toBeNull();
  });

  it('opens quick capture modal via keyboard shortcut N outside inputs', async () => {
    window.localStorage.setItem(
      'semestr.auth.session',
      JSON.stringify({
        accessToken: 'jwt-123',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        refreshToken: 'refresh-123',
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Lucía Paredes',
          email: 'lucia@universidad.edu.pe',
          timezone: 'America/Lima',
          educationLevel: null,
          defaultReminderMinutes: null,
        },
      }),
    );

    const user = userEvent.setup();
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/calendar'],
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Calendario' })).toBeInTheDocument();

    await user.keyboard('n');

    expect(await screen.findByRole('heading', { name: 'Nueva actividad' })).toBeInTheDocument();
  });

  it('opens create course modal from header button and displays success toast with link to /courses', async () => {
    window.localStorage.setItem(
      'semestr.auth.session',
      JSON.stringify({
        accessToken: 'jwt-123',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        refreshToken: 'refresh-123',
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Lucía Paredes',
          email: 'lucia@universidad.edu.pe',
          timezone: 'America/Lima',
          educationLevel: null,
          defaultReminderMinutes: null,
        },
      }),
    );

    const postSpy = vi.spyOn(apiClient, 'POST').mockResolvedValue({
      data: {
        id: 'course-1',
        name: 'Física Moderna',
        color: '#2563EB',
        archived: false,
      },
      response: new Response(null, { status: 201 }),
    } as never);

    const user = userEvent.setup();
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/'],
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Nuevo curso' }));
    expect(await screen.findByRole('heading', { name: 'Nuevo curso' })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Nombre del curso/i), 'Física Moderna');
    await user.click(screen.getByRole('button', { name: 'Crear curso' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/courses', {
        body: {
          name: 'Física Moderna',
          code: null,
          professor: null,
          period: null,
          description: null,
          color: '#2563EB',
        },
      });
    });

    expect(await screen.findByText('Curso "Física Moderna" creado.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver cursos' })).toHaveAttribute('href', '/courses');
  });

  it('redirects /completed to /agenda?tab=completed with Completadas tab selected', async () => {
    window.localStorage.setItem(
      'semestr.auth.session',
      JSON.stringify({
        accessToken: 'jwt-123',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        refreshToken: 'refresh-123',
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Lucía Paredes',
          email: 'lucia@universidad.edu.pe',
          timezone: 'America/Lima',
          educationLevel: null,
          defaultReminderMinutes: null,
        },
      }),
    );

    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/completed'],
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Completadas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
});
