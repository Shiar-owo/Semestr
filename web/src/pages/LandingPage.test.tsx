import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ThemeProvider } from '@/features/theme/ThemeContext';
import { apiClient } from '@/lib/api/client';
import { createTestQueryClient } from '@/test/queryTestUtils';
import '@/i18n';

function seedSession() {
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
        dateFormat: 'WEEKDAY_LONG',
        educationLevel: 'UNIVERSIDAD',
        defaultReminderMinutes: null,
      },
    }),
  );
}

function renderAt(initialEntry: string) {
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe('LandingPage & smart routing (VIS-12, CA-15, CA-09)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.restoreAllMocks();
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

  it('renders landing content at / for unauthenticated visitors with bidirectional links to /login and /register', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(await screen.findByRole('heading', { name: /Tu semestre entero/i })).toBeInTheDocument();
    expect(screen.getByText('Empieza por lo urgente')).toBeInTheDocument();
    expect(screen.getByText('Tu agenda, solo tuya')).toBeInTheDocument();

    const registerLinks = screen.getAllByRole('link', { name: 'Crear cuenta gratis' });
    expect(registerLinks[0]).toHaveAttribute('href', '/register');

    const loginLinks = screen.getAllByRole('link', { name: 'Iniciar sesión' });
    await user.click(loginLinks[0]);
    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión en Semestr' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(await screen.findByRole('heading', { name: /Tu semestre entero/i })).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Crear cuenta gratis' })[0]);
    expect(
      await screen.findByRole('heading', { name: 'Crear cuenta en Semestr' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
  });

  it('switches interactive product preview tabs and supports live mini-demo interactions', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const todayTab = await screen.findByRole('tab', { name: 'Hoy' });
    const calendarTab = screen.getByRole('tab', { name: 'Calendario' });
    const syncTab = screen.getByRole('tab', { name: 'Sincronización y sin internet' });

    expect(todayTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('preview-kpi-overdue')).toHaveTextContent('1');
    expect(screen.getByTestId('preview-kpi-done')).toHaveTextContent('4');

    // Tocar una actividad de ejemplo actualiza los contadores en vivo.
    await user.click(screen.getByRole('button', { name: /Práctica calificada 2/i }));
    expect(screen.getByTestId('preview-kpi-overdue')).toHaveTextContent('0');
    expect(screen.getByTestId('preview-kpi-done')).toHaveTextContent('5');

    // Cambiar de día en el calendario actualiza el panel lateral de detalle.
    await user.click(calendarTab);
    expect(calendarTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Diciembre 2026')).toBeInTheDocument();
    expect(screen.getByTestId('preview-calendar-detail')).toHaveTextContent('Proyecto Grafos');
    await user.click(screen.getByRole('button', { name: /15\s*Examen Cálculo II/i }));
    expect(screen.getByTestId('preview-calendar-detail')).toHaveTextContent('Examen Cálculo II');
    expect(screen.getByTestId('preview-calendar-detail')).toHaveTextContent('09:00 – 11:00');

    // Alternar la simulación sin internet en la pestaña de sincronización.
    await user.click(syncTab);
    expect(syncTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Conecta tu calendario favorito')).toBeInTheDocument();
    expect(screen.getAllByText('Sin internet · Modo consulta').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Simular sin internet' }));
    expect(screen.getByText('Conectado · Todo al día')).toBeInTheDocument();
  });

  it('avoids technical developer jargon across landing copy and all preview tabs', async () => {
    const user = userEvent.setup();
    const { container } = renderAt('/');
    await screen.findByRole('heading', { name: /Tu semestre entero/i });

    const forbiddenTerms = [
      /\bMVP\b/i,
      /\bICS\b/i,
      /\bUTC\b/i,
      /token secreto/i,
      /caché de lectura/i,
      /refresh tokens/i,
      /hash/i,
    ];

    const assertCleanText = () => {
      const text = container.textContent ?? '';
      for (const pattern of forbiddenTerms) {
        expect(text).not.toMatch(pattern);
      }
    };

    assertCleanText();
    await user.click(screen.getByRole('tab', { name: 'Calendario' }));
    assertCleanText();
    await user.click(screen.getByRole('tab', { name: 'Sincronización y sin internet' }));
    assertCleanText();
  });

  it('toggles light and dark theme on LandingPage', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await user.click(screen.getByRole('button', { name: /Cambiar a modo oscuro/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await user.click(screen.getByRole('button', { name: /Cambiar a modo claro/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('opens Today directly at / for authenticated users (CA-09) and previews landing at /welcome', async () => {
    seedSession();
    const { unmount } = renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Tu semestre entero/i })).not.toBeInTheDocument();
    unmount();

    renderAt('/welcome');
    expect(await screen.findByRole('heading', { name: /Tu semestre entero/i })).toBeInTheDocument();
    const appLinks = screen.getAllByRole('link', { name: 'Ir a mi agenda' });
    expect(appLinks.length).toBeGreaterThan(0);
    expect(appLinks[0]).toHaveAttribute('href', '/');
  });

  it.each(['/calendar', '/courses', '/profile'])(
    'redirects unauthenticated visitors on %s to /login (CA-15)',
    async (protectedPath) => {
      renderAt(protectedPath);
      expect(
        await screen.findByRole('heading', { name: 'Iniciar sesión en Semestr' }),
      ).toBeInTheDocument();
    },
  );
});
