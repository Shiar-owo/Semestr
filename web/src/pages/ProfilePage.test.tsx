import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ThemeProvider } from '@/features/theme/ThemeContext';
import { apiClient } from '@/lib/api/client';
import type { UserProfileDto } from '@/lib/api/schema';
import { createTestQueryClient } from '@/test/queryTestUtils';

const BASE_USER: UserProfileDto = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Lucía Paredes',
  email: 'lucia@universidad.edu.pe',
  timezone: 'America/Lima',
  dateFormat: 'WEEKDAY_LONG',
  educationLevel: null,
  defaultReminderMinutes: null,
};

function seedSession(user: UserProfileDto = BASE_USER) {
  window.localStorage.setItem(
    'semestr.auth.session',
    JSON.stringify({
      accessToken: 'jwt-123',
      tokenType: 'Bearer',
      expiresInSeconds: 900,
      refreshToken: 'refresh-123',
      user,
    }),
  );
}

function renderProfilePage() {
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: ['/profile'],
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

describe('ProfilePage (AUT-05)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.restoreAllMocks();
    seedSession();
  });

  it('loads and displays current profile values', async () => {
    const getSpy = vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: BASE_USER,
      response: new Response(null, { status: 200 }),
    } as never);

    renderProfilePage();

    expect(await screen.findByDisplayValue('Lucía Paredes')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/users/me');
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('lucia@universidad.edu.pe');
    expect(screen.getByLabelText('Zona horaria')).toHaveValue('America/Lima');
    expect(screen.getByLabelText('Formato de fecha')).toHaveValue('WEEKDAY_LONG');
    expect(screen.getByTestId('date-format-preview')).toHaveTextContent(/Viernes/);
    expect(screen.getByLabelText('Nivel educativo')).toHaveValue('');
    expect(screen.getByLabelText('Recordatorio por defecto')).toHaveValue('');
  });

  it('updates timezone, date format, education level and reminder, syncing AuthContext and storage', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: BASE_USER,
      response: new Response(null, { status: 200 }),
    } as never);

    const updatedUser: UserProfileDto = {
      ...BASE_USER,
      timezone: 'America/Bogota',
      dateFormat: 'SHORT',
      educationLevel: 'MAESTRIA',
      defaultReminderMinutes: 1440,
    };

    const patchSpy = vi.spyOn(apiClient, 'PATCH').mockResolvedValue({
      data: updatedUser,
      response: new Response(null, { status: 200 }),
    } as never);

    const user = userEvent.setup();
    renderProfilePage();

    await screen.findByDisplayValue('Lucía Paredes');

    await user.selectOptions(screen.getByLabelText('Zona horaria'), 'America/Bogota');
    await user.selectOptions(screen.getByLabelText('Formato de fecha'), 'SHORT');
    expect(screen.getByTestId('date-format-preview')).toHaveTextContent('25/12/2026, 23:59');
    await user.selectOptions(screen.getByLabelText('Nivel educativo'), 'MAESTRIA');
    await user.selectOptions(screen.getByLabelText('Recordatorio por defecto'), '1440');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/users/me', {
        body: {
          name: 'Lucía Paredes',
          timezone: 'America/Bogota',
          dateFormat: 'SHORT',
          educationLevel: 'MAESTRIA',
          defaultReminderMinutes: 1440,
        },
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Perfil actualizado correctamente.');
    expect(screen.getByText('Zona horaria: America/Bogota')).toBeInTheDocument();

    const stored = JSON.parse(window.localStorage.getItem('semestr.auth.session') ?? '{}') as {
      user?: UserProfileDto;
    };
    expect(stored.user?.timezone).toBe('America/Bogota');
    expect(stored.user?.dateFormat).toBe('SHORT');
    expect(stored.user?.educationLevel).toBe('MAESTRIA');
    expect(stored.user?.defaultReminderMinutes).toBe(1440);
  });

  it('shows server validation error when PATCH fails with 400', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: BASE_USER,
      response: new Response(null, { status: 200 }),
    } as never);

    vi.spyOn(apiClient, 'PATCH').mockResolvedValue({
      error: {
        timestamp: '2026-12-21T18:00:00Z',
        status: 400,
        error: 'BUSINESS_RULE_VIOLATION',
        message: 'La zona horaria no es válida. Usa un identificador IANA, por ejemplo America/Lima',
        path: '/api/v1/users/me',
      },
      response: new Response(null, { status: 400 }),
    } as never);

    const user = userEvent.setup();
    renderProfilePage();

    await screen.findByDisplayValue('Lucía Paredes');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La zona horaria no es válida. Usa un identificador IANA, por ejemplo America/Lima',
    );
  });

  it('validates required name client-side and skips PATCH call', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: BASE_USER,
      response: new Response(null, { status: 200 }),
    } as never);
    const patchSpy = vi.spyOn(apiClient, 'PATCH');

    const user = userEvent.setup();
    renderProfilePage();

    const nameInput = await screen.findByDisplayValue('Lucía Paredes');
    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(patchSpy).not.toHaveBeenCalled();
  });

  it('marks only required fields with asterisk and updates appearance theme', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: BASE_USER,
      response: new Response(null, { status: 200 }),
    } as never);

    const user = userEvent.setup();
    renderProfilePage();

    await screen.findByDisplayValue('Lucía Paredes');
    expect(screen.getByLabelText('Nombre completo').closest('div')?.querySelector('label'))
      .toHaveAttribute('data-required', 'true');
    expect(screen.getByLabelText('Zona horaria').closest('div')?.querySelector('label'))
      .toHaveAttribute('data-required', 'true');
    expect(screen.getByLabelText('Nivel educativo').closest('div')?.querySelector('label'))
      .not.toHaveAttribute('data-required');

    const darkButton = screen.getByRole('button', { name: 'Oscuro' });
    await user.click(darkButton);
    expect(darkButton).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('generates, copies, regenerates (with confirmation) and revokes private ICS feed link (VIS-10, CA-13)', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: { ...BASE_USER, hasCalendarToken: false },
      response: new Response(null, { status: 200 }),
    } as never);
    const postSpy = vi
      .spyOn(apiClient, 'POST')
      .mockResolvedValueOnce({
        data: {
          token: 'token-1',
          feedPath: '/api/v1/calendar/token-1.ics',
          generatedAt: '2026-12-26T20:00:00Z',
        },
        response: new Response(null, { status: 200 }),
      } as never)
      .mockResolvedValueOnce({
        data: {
          token: 'token-2',
          feedPath: '/api/v1/calendar/token-2.ics',
          generatedAt: '2026-12-26T20:05:00Z',
        },
        response: new Response(null, { status: 200 }),
      } as never);
    const deleteSpy = vi.spyOn(apiClient, 'DELETE').mockResolvedValue({
      response: new Response(null, { status: 204 }),
    } as never);

    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    renderProfilePage();

    expect(await screen.findByTestId('ics-status-badge')).toHaveTextContent('Sin enlace activo');

    await user.click(screen.getByRole('button', { name: 'Generar enlace ICS' }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByTestId('ics-status-badge')).toHaveTextContent('Enlace activo');
    expect(screen.getByTestId('ics-feed-url')).toHaveValue(
      'http://localhost:8080/api/v1/calendar/token-1.ics',
    );

    await user.click(screen.getByRole('button', { name: 'Copiar enlace' }));
    expect(await screen.findByRole('button', { name: 'Enlace copiado' })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith('http://localhost:8080/api/v1/calendar/token-1.ics');

    // Regenerate requires confirmation
    await user.click(screen.getByRole('button', { name: 'Regenerar enlace' }));
    await user.click(screen.getByRole('button', { name: 'Sí, regenerar' }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByTestId('ics-feed-url')).toHaveValue(
      'http://localhost:8080/api/v1/calendar/token-2.ics',
    );

    // Revoke requires confirmation
    await user.click(screen.getByRole('button', { name: 'Revocar enlace' }));
    await user.click(screen.getByRole('button', { name: 'Sí, revocar' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/users/me/calendar-token');
    });
    expect(await screen.findByTestId('ics-status-badge')).toHaveTextContent('Sin enlace activo');
    expect(screen.queryByTestId('ics-feed-url')).not.toBeInTheDocument();
  });
});
