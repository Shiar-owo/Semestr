import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/test/queryTestUtils';
import { AgendaPage } from './AgendaPage';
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

function renderAgenda(initialEntry = '/agenda') {
  const router = createMemoryRouter(
    [
      { path: '/agenda', element: <AgendaPage /> },
      { path: '/completed', element: <div>Completadas</div> },
      { path: '/activities/:id', element: <div>Detalle</div> },
    ],
    { initialEntries: [initialEntry] },
  );
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('AgendaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('groups activities with course chip and expands collapsible completed section', async () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400 * 1000).toISOString();
    const laterTodayOrSoon = new Date(now.getTime() + 72 * 3600 * 1000).toISOString();

    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: [{ id: 'c-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({
        data: {
          content: [
            {
              id: 'a-ov',
              courseId: 'c-1',
              title: 'Entrega atrasada',
              type: 'TAREA',
              dueDate: yesterday,
              allDay: false,
              priority: 'ALTA',
              status: 'PENDIENTE',
              overdue: true,
            },
            {
              id: 'a-up',
              courseId: null,
              title: 'Exposición próxima',
              type: 'EXPOSICION',
              dueDate: laterTodayOrSoon,
              allDay: false,
              priority: 'MEDIA',
              status: 'PENDIENTE',
              overdue: false,
            },
            {
              id: 'a-done',
              courseId: null,
              title: 'Tarea terminada',
              type: 'TAREA',
              dueDate: yesterday,
              allDay: false,
              priority: 'BAJA',
              status: 'COMPLETADA',
              overdue: false,
            },
          ],
          page: 0,
          size: 50,
          totalElements: 3,
          totalPages: 1,
        },
        response: { ok: true, status: 200 },
      });
    });

    const user = userEvent.setup();
    renderAgenda();

    expect(await screen.findByText('Entrega atrasada')).toBeInTheDocument();
    expect(screen.getByText('Exposición próxima')).toBeInTheDocument();
    expect(screen.getByText('Atrasadas')).toBeInTheDocument();
    expect(screen.getByText('Próximas')).toBeInTheDocument();
    expect(screen.queryByText('Tarea terminada')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Completadas/ }));
    expect(await screen.findByText('Tarea terminada')).toBeInTheDocument();

    expect(mockGet).toHaveBeenCalledWith('/activities', {
      params: {
        query: {
          page: 0,
          size: 50,
          include_archived_courses: false,
        },
      },
    });

    mockPost.mockResolvedValue({
      data: {
        id: 'a-up',
        courseId: null,
        title: 'Exposición próxima',
        type: 'EXPOSICION',
        dueDate: laterTodayOrSoon,
        allDay: false,
        priority: 'MEDIA',
        status: 'COMPLETADA',
        overdue: false,
      },
      response: { ok: true, status: 200 },
    });

    await user.click(screen.getByRole('button', { name: 'Completar Exposición próxima' }));
    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/complete', {
        params: { path: { id: 'a-up' } },
      });
    });
  });

  it('shows filtered empty state and clears filters', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({ data: [], response: { ok: true, status: 200 } });
      }
      return Promise.resolve({
        data: { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 },
        response: { ok: true, status: 200 },
      });
    });

    const user = userEvent.setup();
    renderAgenda('/agenda?priority=ALTA');

    expect(await screen.findByText('Sin resultados para estos filtros')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /Limpiar filtros/ })[0]);

    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith('/activities', {
        params: {
          query: {
            page: 0,
            size: 50,
            include_archived_courses: false,
          },
        },
      });
    });
  });

  it('applies all 6 filter controls atomically (without losing them when resetting page) and auto-expands completed-only results', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: [{ id: 'c-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({
        data: {
          content: [
            {
              id: 'a-done-only',
              courseId: 'c-1',
              title: 'Examen pasado',
              type: 'EXAMEN',
              dueDate: '2026-12-20T15:00:00Z',
              allDay: false,
              priority: 'ALTA',
              status: 'COMPLETADA',
              overdue: false,
            },
          ],
          page: 0,
          size: 50,
          totalElements: 1,
          totalPages: 1,
        },
        response: { ok: true, status: 200 },
      });
    });

    const user = userEvent.setup();
    renderAgenda('/agenda?page=2');

    // Al estar en página 2, aplicar filtros debe actualizar el filtro y limpiar page atómicamente.
    expect(await screen.findByText('Cálculo II')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Curso'), 'c-1');
    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith('/activities', {
        params: {
          query: {
            course_id: 'c-1',
            page: 0,
            size: 50,
          },
        },
      });
    });

    await user.selectOptions(screen.getByLabelText('Estado'), 'COMPLETADA');
    await user.selectOptions(screen.getByLabelText('Tipo'), 'EXAMEN');
    await user.selectOptions(screen.getByLabelText('Prioridad'), 'ALTA');

    const overdueToggle = screen.getByRole('button', { name: 'Solo atrasadas' });
    await user.click(overdueToggle);
    expect(overdueToggle).toHaveAttribute('aria-pressed', 'true');

    await user.type(
      screen.getByPlaceholderText('Buscar por título o descripción...'),
      'Examen',
    );

    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith('/activities', {
        params: {
          query: {
            course_id: 'c-1',
            status: 'COMPLETADA',
            type: 'EXAMEN',
            priority: 'ALTA',
            overdue: true,
            q: 'Examen',
            page: 0,
            size: 50,
          },
        },
      });
    });

    expect(screen.getByRole('button', { name: /6 filtros activos/i })).toBeInTheDocument();
    expect(await screen.findByText('Examen pasado')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Limpiar filtros/i }));
    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith('/activities', {
        params: {
          query: {
            page: 0,
            size: 50,
            include_archived_courses: false,
          },
        },
      });
    });
    expect(overdueToggle).toHaveAttribute('aria-pressed', 'false');
  });
});
