import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ThemeProvider } from '@/features/theme/ThemeContext';
import { apiClient } from '@/lib/api/client';
import {
  getUserLastSyncedKey,
  getUserQueryCacheKey,
} from '@/lib/offline/queryCachePersistence';
import { queryClient } from '@/lib/queryClient';
import { OnlineStatusProvider } from './OnlineStatusContext';
import { PersistedQueryProvider } from './PersistedQueryProvider';
import '@/i18n';

const USER_ID = '11111111-1111-1111-1111-111111111111';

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

function seedSession() {
  window.localStorage.setItem(
    'semestr.auth.session',
    JSON.stringify({
      accessToken: 'jwt-123',
      tokenType: 'Bearer',
      expiresInSeconds: 900,
      refreshToken: 'refresh-123',
      user: {
        id: USER_ID,
        name: 'Lucía Paredes',
        email: 'lucia@universidad.edu.pe',
        timezone: 'America/Lima',
        dateFormat: 'WEEKDAY_LONG',
        educationLevel: null,
        defaultReminderMinutes: null,
      },
    }),
  );
}

function renderApp(initialEntry = '/agenda') {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });
  return render(
    <ThemeProvider>
      <OnlineStatusProvider>
        <AuthProvider>
          <PersistedQueryProvider>
            <RouterProvider router={router} />
          </PersistedQueryProvider>
        </AuthProvider>
      </OnlineStatusProvider>
    </ThemeProvider>,
  );
}

const SAMPLE_ACTIVITY = {
  id: 'act-offline-1',
  courseId: 'course-1',
  title: 'Proyecto final de Cálculo',
  description: 'Entregar informe PDF',
  type: 'PROYECTO',
  dueDate: '2026-12-30T23:59:00Z',
  endDate: null,
  allDay: false,
  priority: 'ALTA',
  status: 'PENDIENTE',
  overdue: false,
};

describe('Offline read cache (VIS-11, RN-13, CA-14, RNF-04)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    queryClient.clear();
    setNavigatorOnline(true);
    seedSession();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    queryClient.clear();
    if (ORIGINAL_ON_LINE_DESCRIPTOR) {
      Object.defineProperty(window.navigator, 'onLine', ORIGINAL_ON_LINE_DESCRIPTOR);
    } else {
      Reflect.deleteProperty(window.navigator, 'onLine');
    }
    vi.restoreAllMocks();
  });

  it('hydrates cached agenda on offline cold start, shows timestamp, and blocks edits (CA-14)', async () => {
    vi.spyOn(apiClient, 'GET').mockImplementation(((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: [{ id: 'course-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
          response: new Response(null, { status: 200 }),
        });
      }
      if (path === '/activities') {
        return Promise.resolve({
          data: {
            content: [SAMPLE_ACTIVITY],
            page: 0,
            size: 50,
            totalElements: 1,
            totalPages: 1,
          },
          response: new Response(null, { status: 200 }),
        });
      }
      return Promise.resolve({
        data: undefined,
        response: new Response(null, { status: 404 }),
      });
    }) as never);

    // Carga online inicial y espera persistencia con throttle (100 ms).
    const firstRender = renderApp('/agenda');
    expect(await screen.findByText('Proyecto final de Cálculo')).toBeInTheDocument();
    await waitFor(
      () => {
        expect(window.localStorage.getItem(getUserQueryCacheKey(USER_ID))).not.toBeNull();
        expect(window.localStorage.getItem(getUserLastSyncedKey(USER_ID))).not.toBeNull();
      },
      { timeout: 1500 },
    );
    firstRender.unmount();

    // Simula reapertura en frío sin conexión.
    queryClient.clear();
    setNavigatorOnline(false);
    vi.restoreAllMocks();
    const offlineGetSpy = vi.spyOn(apiClient, 'GET').mockImplementation((() => {
      throw new Error('No se debe llamar a la red estando sin conexión');
    }) as never);

    const user = userEvent.setup();
    renderApp('/agenda');

    expect(await screen.findByText('Proyecto final de Cálculo')).toBeInTheDocument();
    expect(screen.getByTestId('offline-readonly-banner')).toHaveTextContent(
      'Sin conexión (solo lectura)',
    );
    expect(screen.getByTestId('offline-last-synced')).toHaveTextContent(/Última actualización:/);
    expect(offlineGetSpy).not.toHaveBeenCalled();

    // Acciones de escritura deshabilitadas y atajo N bloqueado.
    expect(screen.getByRole('button', { name: 'Nuevo curso' })).toBeDisabled();
    const newActivityButtons = screen.getAllByRole('button', { name: 'Nueva actividad' });
    for (const button of newActivityButtons) {
      expect(button).toBeDisabled();
    }
    expect(
      screen.getByRole('button', { name: 'Completar Proyecto final de Cálculo' }),
    ).toBeDisabled();

    await user.keyboard('n');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Abrir el detalle de una actividad cacheada muestra sus datos en solo lectura.
    await user.click(screen.getByRole('link', { name: /Proyecto final de Cálculo/ }));
    expect(
      await screen.findByRole('heading', { name: 'Proyecto final de Cálculo' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Cálculo II')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
  });

  it('toggles read-only banner on disconnect and refetches on reconnect', async () => {
    const getSpy = vi.spyOn(apiClient, 'GET').mockImplementation(((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: [],
          response: new Response(null, { status: 200 }),
        });
      }
      return Promise.resolve({
        data: {
          content: [SAMPLE_ACTIVITY],
          page: 0,
          size: 50,
          totalElements: 1,
          totalPages: 1,
        },
        response: new Response(null, { status: 200 }),
      });
    }) as never);

    renderApp('/agenda');
    expect(await screen.findByText('Proyecto final de Cálculo')).toBeInTheDocument();
    const initialCalls = getSpy.mock.calls.length;
    expect(screen.queryByTestId('offline-readonly-banner')).not.toBeInTheDocument();

    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    expect(await screen.findByTestId('offline-readonly-banner')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Completar Proyecto final de Cálculo' }),
    ).toBeDisabled();

    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(screen.queryByTestId('offline-readonly-banner')).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Completar Proyecto final de Cálculo' }),
    ).toBeEnabled();
    await waitFor(() => {
      expect(getSpy.mock.calls.length).toBeGreaterThan(initialCalls);
    });
  });

  it('shows uncached offline card when opening an uncached screen without connection', async () => {
    setNavigatorOnline(false);
    const getSpy = vi.spyOn(apiClient, 'GET');

    renderApp('/courses');

    expect(await screen.findByTestId('offline-uncached-state')).toHaveTextContent(
      'Vista no disponible sin conexión',
    );
    expect(getSpy).not.toHaveBeenCalled();
  });

  it('purges per-user persisted cache on logout and does not rewrite it after throttle (RNF-04)', async () => {
    vi.spyOn(apiClient, 'GET').mockImplementation(((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: [{ id: 'course-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
          response: new Response(null, { status: 200 }),
        });
      }
      return Promise.resolve({
        data: {
          content: [SAMPLE_ACTIVITY],
          page: 0,
          size: 50,
          totalElements: 1,
          totalPages: 1,
        },
        response: new Response(null, { status: 200 }),
      });
    }) as never);
    vi.spyOn(apiClient, 'POST').mockResolvedValue({
      response: new Response(null, { status: 204 }),
    } as never);

    const user = userEvent.setup();
    renderApp('/agenda');

    expect(await screen.findByText('Proyecto final de Cálculo')).toBeInTheDocument();
    await waitFor(
      () => {
        expect(window.localStorage.getItem(getUserQueryCacheKey(USER_ID))).not.toBeNull();
        expect(window.localStorage.getItem(getUserLastSyncedKey(USER_ID))).not.toBeNull();
      },
      { timeout: 1500 },
    );

    const logoutButtons = screen.getAllByRole('button', { name: 'Cerrar sesión' });
    await user.click(logoutButtons[0]);

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión en Semestr' }),
    ).toBeInTheDocument();

    expect(window.localStorage.getItem(getUserQueryCacheKey(USER_ID))).toBeNull();
    expect(window.localStorage.getItem(getUserLastSyncedKey(USER_ID))).toBeNull();

    // Espera más del throttleTime (100 ms) para asegurar que no se re-escribe caché tras logout.
    await new Promise((resolve) => {
      window.setTimeout(resolve, 250);
    });
    expect(window.localStorage.getItem(getUserQueryCacheKey(USER_ID))).toBeNull();
    expect(window.localStorage.getItem(getUserLastSyncedKey(USER_ID))).toBeNull();
  });
});
