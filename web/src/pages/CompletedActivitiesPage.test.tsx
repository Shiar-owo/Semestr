import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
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

const SAMPLE_COURSES: CourseDto[] = [
  { id: 'c-1', name: 'Cálculo II', color: '#2563EB', archived: false },
  { id: 'c-2', name: 'Física I', color: '#059669', archived: true },
];

const nowIso = new Date().toISOString();
const lastWeekIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_ACTIVITIES: ActivityDto[] = [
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
  {
    id: 'act-c2',
    courseId: 'c-2',
    title: 'Informe de óptica',
    type: 'PROYECTO',
    dueDate: lastWeekIso,
    allDay: false,
    priority: 'ALTA',
    status: 'COMPLETADA',
    completedAt: lastWeekIso,
  },
];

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
    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: SAMPLE_COURSES,
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({
        data: {
          content: SAMPLE_ACTIVITIES,
          page: 0,
          size: 50,
          totalElements: SAMPLE_ACTIVITIES.length,
          totalPages: 1,
        },
        response: { ok: true, status: 200 },
      });
    });
  });

  it('groups by week by default, displays course chips (including archived), and supports reopening', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: SAMPLE_COURSES,
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({
        data: {
          content: [SAMPLE_ACTIVITIES[0]],
          page: 0,
          size: 50,
          totalElements: 1,
          totalPages: 1,
        },
        response: { ok: true, status: 200 },
      });
    });
    mockPost.mockResolvedValue({
      data: { id: 'act-c1', status: 'PENDIENTE', completedAt: null },
      response: { ok: true, status: 200 },
    });

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Laboratorio 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Por semana' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Por curso' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('heading', { name: 'Esta semana' })).toBeInTheDocument();
    const currentWeekSection = screen.getByRole('region', { name: 'Esta semana' });
    expect(within(currentWeekSection).getByText('Cálculo II')).toBeInTheDocument();

    expect(mockGet).toHaveBeenCalledWith('/activities', {
      params: {
        query: { status: 'COMPLETADA', page: 0, size: 50, sort: 'completedAt,desc' },
      },
    });
    expect(mockGet).toHaveBeenCalledWith('/courses', { params: undefined });

    await user.click(screen.getByRole('button', { name: 'Reabrir Laboratorio 1' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/reopen', {
        params: { path: { id: 'act-c1' } },
      });
    });
    expect(await screen.findByText('Aún no tienes actividades completadas')).toBeInTheDocument();
  });

  it('switches between week grouping, course grouping, and combined week + course grouping', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Esta semana' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Semana pasada' })).toBeInTheDocument();

    // Activar Por curso junto con Por semana -> subgrupos plegables dentro de cada semana
    await user.click(screen.getByRole('button', { name: 'Por curso' }));
    const currentWeekSection = screen.getByRole('region', { name: 'Esta semana' });
    const weekCalcHeading = within(currentWeekSection).getByRole('heading', {
      level: 3,
      name: /Cálculo II/i,
    });
    const weekCalcToggle = within(weekCalcHeading).getByRole('button', { name: /Cálculo II/i });
    expect(weekCalcToggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(weekCalcToggle);
    expect(weekCalcToggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(currentWeekSection).queryByText('Laboratorio 1')).not.toBeInTheDocument();
    await user.click(weekCalcToggle);
    expect(weekCalcToggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(currentWeekSection).getByText('Laboratorio 1')).toBeInTheDocument();

    // Desactivar Por semana -> solo agrupación por curso (plegable/desplegable)
    await user.click(screen.getByRole('button', { name: 'Por semana' }));
    expect(screen.queryByRole('heading', { name: 'Esta semana' })).not.toBeInTheDocument();
    const calcHeading = screen.getByRole('heading', { level: 2, name: /Cálculo II/i });
    expect(calcHeading).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Física I/i })).toBeInTheDocument();

    const calcToggle = within(calcHeading).getByRole('button', { name: /Cálculo II/i });
    expect(calcToggle).toHaveAttribute('aria-expanded', 'true');
    const completedTreeList = screen.getByText('Laboratorio 1').closest('ul');
    expect(completedTreeList).toHaveClass('course-tree-list');
    expect(completedTreeList?.closest('[data-tree-branch="true"]')).not.toBeNull();
    await user.click(calcToggle);
    expect(calcToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Laboratorio 1')).not.toBeInTheDocument();
    await user.click(calcToggle);
    expect(calcToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Laboratorio 1')).toBeInTheDocument();
  });

  it('filters by activity name (q), course (course_id), date range (from/to) and clears filters', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Laboratorio 1');

    // Buscar por nombre (debounced)
    await user.type(
      screen.getByPlaceholderText('Buscar por nombre de la actividad...'),
      'Lab',
    );
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/activities', {
        params: {
          query: {
            status: 'COMPLETADA',
            page: 0,
            size: 50,
            sort: 'completedAt,desc',
            q: 'Lab',
          },
        },
      });
    });

    // Filtrar por curso
    await user.selectOptions(screen.getByLabelText('Curso'), 'c-1');
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/activities', {
        params: {
          query: {
            status: 'COMPLETADA',
            page: 0,
            size: 50,
            sort: 'completedAt,desc',
            q: 'Lab',
            course_id: 'c-1',
          },
        },
      });
    });

    // Filtrar por rango de fechas
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-15' } });
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/activities', {
        params: {
          query: {
            status: 'COMPLETADA',
            page: 0,
            size: 50,
            sort: 'completedAt,desc',
            q: 'Lab',
            course_id: 'c-1',
            from: '2026-12-01T05:00:00.000Z',
            to: '2026-12-16T04:59:59.999Z',
          },
        },
      });
    });

    // Limpiar filtros
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByPlaceholderText('Buscar por nombre de la actividad...')).toHaveValue('');
    expect(screen.getByLabelText('Curso')).toHaveValue('');
    expect(screen.getByLabelText('Desde')).toHaveValue('');
    expect(screen.getByLabelText('Hasta')).toHaveValue('');
  });

  it('shows validation alert and blocks request when from date is after to date', async () => {
    renderPage();
    await screen.findByText('Laboratorio 1');

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-20' } });
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/activities', {
        params: {
          query: {
            status: 'COMPLETADA',
            page: 0,
            size: 50,
            sort: 'completedAt,desc',
            from: '2026-12-20T05:00:00.000Z',
          },
        },
      });
    });

    const callsBeforeInvalid = mockGet.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-10' } });

    expect(
      await screen.findByText('La fecha "Desde" no puede ser posterior a "Hasta".'),
    ).toBeInTheDocument();
    expect(
      mockGet.mock.calls
        .slice(callsBeforeInvalid)
        .filter(([path]) => path === '/activities'),
    ).toHaveLength(0);
  });

  it('shows empty state when no completed activities exist', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({ data: [], response: { ok: true, status: 200 } });
      }
      return Promise.resolve({
        data: { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 },
        response: { ok: true, status: 200 },
      });
    });

    renderPage();

    expect(await screen.findByText('Aún no tienes actividades completadas')).toBeInTheDocument();
  });

  it('shows filtered empty state with clear button when active filters return no items', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Laboratorio 1');

    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
      }
      return Promise.resolve({
        data: { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 },
        response: { ok: true, status: 200 },
      });
    });

    await user.selectOptions(screen.getByLabelText('Curso'), 'c-2');

    expect(
      await screen.findByText('Sin actividades completadas para estos filtros'),
    ).toBeInTheDocument();
  });
});
