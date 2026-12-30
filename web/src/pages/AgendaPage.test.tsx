import { render, screen, waitFor, within } from '@testing-library/react';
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

  it('defaults to Pendientes tab without duplicate header buttons, supports Por fecha / Por curso grouping, and completes with undo', async () => {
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
          ],
          page: 0,
          size: 50,
          totalElements: 2,
          totalPages: 1,
        },
        response: { ok: true, status: 200 },
      });
    });

    const user = userEvent.setup();
    renderAgenda();

    expect(await screen.findByText('Entrega atrasada')).toBeInTheDocument();
    expect(screen.getByText('Exposición próxima')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Pendientes' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('link', { name: 'Ver completadas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nueva actividad' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Estado')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Atrasadas' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Próximas' })).toBeInTheDocument();

    expect(mockGet).toHaveBeenCalledWith('/activities', {
      params: {
        query: {
          status: 'PENDIENTE',
          page: 0,
          size: 50,
          include_archived_courses: false,
        },
      },
    });

    // Cambiar agrupación a Por curso
    await user.click(screen.getByRole('button', { name: 'Por curso' }));
    const calcSection = screen.getByRole('region', { name: 'Cálculo II' });
    const noCourseSection = screen.getByRole('region', { name: 'Sin curso' });
    expect(within(calcSection).getByText('Entrega atrasada')).toBeInTheDocument();
    expect(within(noCourseSection).getByText('Exposición próxima')).toBeInTheDocument();
    expect(
      calcSection.compareDocumentPosition(noCourseSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Plegar y expandir grupo de curso individualmente
    const calcToggle = within(calcSection).getByRole('button', { name: /Cálculo II/i });
    expect(calcToggle).toHaveAttribute('aria-expanded', 'true');
    const calcTreeBranch = calcSection.querySelector('[data-tree-branch="true"]') as HTMLElement | null;
    expect(calcTreeBranch).not.toBeNull();
    expect(calcTreeBranch?.style.getPropertyValue('--tree-color')).toBe('#2563EB');
    expect(calcTreeBranch?.querySelector('ul.course-tree-list')).not.toBeNull();
    await user.click(calcToggle);
    expect(calcToggle).toHaveAttribute('aria-expanded', 'false');
    expect(calcSection.querySelector('[data-tree-branch="true"]')).toBeNull();
    expect(within(calcSection).queryByText('Entrega atrasada')).not.toBeInTheDocument();
    expect(within(noCourseSection).getByText('Exposición próxima')).toBeInTheDocument();

    await user.click(calcToggle);
    expect(calcToggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(calcSection).getByText('Entrega atrasada')).toBeInTheDocument();

    // Contraer todo y Expandir todo
    await user.click(screen.getByRole('button', { name: 'Contraer todo' }));
    expect(calcToggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(noCourseSection).getByRole('button', { name: /Sin curso/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByText('Entrega atrasada')).not.toBeInTheDocument();
    expect(screen.queryByText('Exposición próxima')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Expandir todo' }));
    expect(calcToggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(calcSection).getByText('Entrega atrasada')).toBeInTheDocument();
    expect(within(noCourseSection).getByText('Exposición próxima')).toBeInTheDocument();

    // Completar inline y deshacer con Reabrir
    mockPost.mockImplementation((path: string) => {
      if (path === '/activities/{id}/complete') {
        return Promise.resolve({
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
      }
      return Promise.resolve({
        data: {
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
        response: { ok: true, status: 200 },
      });
    });

    await user.click(screen.getByRole('button', { name: 'Completar Exposición próxima' }));
    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/complete', {
        params: { path: { id: 'a-up' } },
      });
    });

    const undoBtn = await screen.findByRole('button', { name: 'Reabrir' });
    await user.click(undoBtn);
    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/reopen', {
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
            status: 'PENDIENTE',
            page: 0,
            size: 50,
            include_archived_courses: false,
          },
        },
      });
    });
  });

  it('applies all pending filter controls atomically from page=2 without losing filters', async () => {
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
              id: 'a-match',
              courseId: 'c-1',
              title: 'Examen parcial',
              type: 'EXAMEN',
              dueDate: '2026-12-20T15:00:00Z',
              allDay: false,
              priority: 'ALTA',
              status: 'PENDIENTE',
              overdue: true,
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

    expect(await screen.findByRole('option', { name: 'Cálculo II' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Curso'), 'c-1');
    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith('/activities', {
        params: {
          query: {
            status: 'PENDIENTE',
            course_id: 'c-1',
            page: 0,
            size: 50,
          },
        },
      });
    });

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
            status: 'PENDIENTE',
            course_id: 'c-1',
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

    expect(screen.getByRole('button', { name: /5 filtros activos/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Limpiar filtros/i }));
    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith('/activities', {
        params: {
          query: {
            status: 'PENDIENTE',
            page: 0,
            size: 50,
            include_archived_courses: false,
          },
        },
      });
    });
    expect(overdueToggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches to Completadas tab and supports opening /agenda?tab=completed directly', async () => {
    const nowIso = new Date().toISOString();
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
              id: 'act-c1',
              courseId: 'c-1',
              title: 'Laboratorio 1',
              type: 'TAREA',
              dueDate: nowIso,
              allDay: false,
              priority: 'MEDIA',
              status: 'COMPLETADA',
              completedAt: nowIso,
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
    renderAgenda('/agenda?tab=completed');

    expect(screen.getByRole('tab', { name: 'Completadas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByText('Laboratorio 1')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Esta semana' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Pendientes' }));
    expect(screen.getByRole('tab', { name: 'Pendientes' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
});
