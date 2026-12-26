import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/test/queryTestUtils';
import { CompletedActivitiesPage } from './CompletedActivitiesPage';
import '@/i18n';

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Lucía',
      email: 'lucia@universidad.edu.pe',
      timezone: 'America/Lima',
    },
  }),
}));

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiClient: {
    GET: (...args: unknown[]) => mockGet(...args),
    POST: (...args: unknown[]) => mockPost(...args),
  },
  parseApiError: (_err: unknown, fallback: string) => fallback,
}));

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/completed', element: <CompletedActivitiesPage /> },
      { path: '/activities/:id', element: <div>Detalle</div> },
    ],
    { initialEntries: ['/completed'] },
  );
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('CompletedActivitiesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists completed activities and removes item when reopened', async () => {
    mockGet.mockResolvedValue({
      data: {
        content: [
          {
            id: 'act-c1',
            title: 'Laboratorio 1',
            type: 'TAREA',
            dueDate: '2026-12-10T23:59:00Z',
            allDay: false,
            priority: 'MEDIA',
            status: 'COMPLETADA',
            completedAt: '2026-12-10T18:00:00Z',
          },
        ],
        page: 0,
        size: 50,
        totalElements: 1,
        totalPages: 1,
      },
      response: { ok: true, status: 200 },
    });
    mockPost.mockResolvedValue({
      data: { id: 'act-c1', status: 'PENDIENTE', completedAt: null },
      response: { ok: true, status: 200 },
    });

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Laboratorio 1')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/activities', {
      params: { query: { status: 'COMPLETADA', page: 0, size: 50 } },
    });

    await user.click(screen.getByRole('button', { name: 'Reabrir Laboratorio 1' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/reopen', {
        params: { path: { id: 'act-c1' } },
      });
    });
    expect(await screen.findByText('Aún no tienes actividades completadas')).toBeInTheDocument();
  });

  it('shows empty state when no completed activities exist', async () => {
    mockGet.mockResolvedValue({
      data: { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 },
      response: { ok: true, status: 200 },
    });

    renderPage();

    expect(await screen.findByText('Aún no tienes actividades completadas')).toBeInTheDocument();
  });
});
