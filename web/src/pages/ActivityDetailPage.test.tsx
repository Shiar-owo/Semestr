import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/test/queryTestUtils';
import { ActivityDetailPage } from './ActivityDetailPage';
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
const mockPatch = vi.fn();
const mockDelete = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiClient: {
    GET: (...args: unknown[]) => mockGet(...args),
    POST: (...args: unknown[]) => mockPost(...args),
    PATCH: (...args: unknown[]) => mockPatch(...args),
    DELETE: (...args: unknown[]) => mockDelete(...args),
  },
  parseApiError: (_err: unknown, fallback: string) => fallback,
}));

function renderDetail(id = 'act-1') {
  const router = createMemoryRouter(
    [
      { path: '/activities/:id', element: <ActivityDetailPage /> },
      { path: '/agenda', element: <div>Agenda destino</div> },
    ],
    { initialEntries: [`/activities/${id}`] },
  );
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('ActivityDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders activity detail with course chip and allows editing', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/{id}') {
        return Promise.resolve({
          data: {
            id: 'act-1',
            courseId: 'course-1',
            title: 'Práctica calificada 2',
            description: 'Capítulos 4 y 5',
            type: 'EXAMEN',
            dueDate: '2026-12-31T04:59:00Z',
            allDay: false,
            priority: 'ALTA',
            status: 'PENDIENTE',
          },
          response: { status: 200, ok: true },
        });
      }
      if (path === '/courses/{id}') {
        return Promise.resolve({
          data: {
            id: 'course-1',
            name: 'Cálculo II',
            color: '#2563EB',
            archived: false,
          },
          response: { status: 200, ok: true },
        });
      }
      if (path === '/courses') {
        return Promise.resolve({
          data: [{ id: 'course-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
          response: { status: 200, ok: true },
        });
      }
      return Promise.resolve({ data: undefined, response: { status: 404, ok: false } });
    });

    mockPatch.mockResolvedValue({
      data: {
        id: 'act-1',
        courseId: 'course-1',
        title: 'Examen parcial',
        description: 'Capítulos 4 y 5',
        type: 'EXAMEN',
        dueDate: '2026-12-31T04:59:00Z',
        allDay: false,
        priority: 'ALTA',
        status: 'PENDIENTE',
      },
      response: { status: 200, ok: true },
    });

    const user = userEvent.setup();
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Práctica calificada 2' })).toBeInTheDocument();
    expect(await screen.findByText('Cálculo II')).toBeInTheDocument();
    expect(screen.getByText('Fecha de entrega')).toBeInTheDocument();
    expect(screen.getByText('Hora de fin')).toBeInTheDocument();
    expect(screen.getByText('No definida')).toBeInTheDocument();
    expect(screen.getByText('Curso')).toBeInTheDocument();
    expect(screen.getByText('Tipo')).toBeInTheDocument();
    expect(screen.getByText('Examen')).toBeInTheDocument();
    expect(screen.getByText('Prioridad')).toBeInTheDocument();
    expect(screen.getByText('Alta')).toBeInTheDocument();
    expect(screen.getByText('Recordatorio')).toBeInTheDocument();
    expect(screen.getByText('Descripción')).toBeInTheDocument();
    expect(screen.getByText('Capítulos 4 y 5')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    // Inline edit inside the page card (no modal dialog) and Completar disabled
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Editar actividad')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completar' })).toBeDisabled();

    const titleInput = await screen.findByLabelText(/Título/);
    await user.clear(titleInput);
    await user.type(titleInput, 'Examen parcial');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByRole('heading', { name: 'Examen parcial' })).toBeInTheDocument();
    expect(screen.queryByText('Editar actividad')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completar' })).toBeEnabled();

    // Canceling inline edit restores detail view without calling PATCH again
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    expect(screen.getByText('Editar actividad')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completar' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Editar actividad')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completar' })).toBeEnabled();
    expect(mockPatch).toHaveBeenCalledTimes(1);
  });

  it('shows not found state when API returns 404', async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { message: 'No encontrada' },
      response: { status: 404, ok: false },
    });

    renderDetail('missing');

    expect(await screen.findByText('Actividad no encontrada')).toBeInTheDocument();
  });

  it('deletes activity after confirmation and navigates to agenda', async () => {
    mockGet.mockResolvedValue({
      data: {
        id: 'act-1',
        courseId: null,
        title: 'Tarea para borrar',
        type: 'TAREA',
        dueDate: '2026-12-31T04:59:00Z',
        allDay: false,
        priority: 'MEDIA',
        status: 'PENDIENTE',
      },
      response: { status: 200, ok: true },
    });
    mockDelete.mockResolvedValue({
      error: undefined,
      response: { status: 204, ok: true },
    });

    const user = userEvent.setup();
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Tarea para borrar' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, eliminar' }));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/activities/{id}', {
        params: { path: { id: 'act-1' } },
      });
    });
    expect(await screen.findByText('Agenda destino')).toBeInTheDocument();
  });

  it('displays all-day badge when activity is allDay', async () => {
    mockGet.mockResolvedValue({
      data: {
        id: 'act-all-day',
        courseId: null,
        title: 'Entrega final',
        type: 'PROYECTO',
        dueDate: '2026-12-14T05:00:00Z',
        endDate: null,
        allDay: true,
        priority: 'ALTA',
        status: 'PENDIENTE',
      },
      response: { status: 200, ok: true },
    });

    renderDetail('act-all-day');

    expect(await screen.findByRole('heading', { name: 'Entrega final' })).toBeInTheDocument();
    expect(screen.getByText('Todo el día')).toBeInTheDocument();
  });

  it('completes and reopens an overdue activity updating the Atrasada badge', async () => {
    mockGet.mockResolvedValue({
      data: {
        id: 'act-ov',
        courseId: null,
        title: 'Tarea vencida',
        type: 'TAREA',
        dueDate: '2026-12-01T15:00:00Z',
        endDate: null,
        allDay: false,
        priority: 'ALTA',
        status: 'EN_PROGRESO',
        overdue: true,
      },
      response: { status: 200, ok: true },
    });
    mockPost.mockImplementation((path: string) => {
      if (path === '/activities/{id}/complete') {
        return Promise.resolve({
          data: {
            id: 'act-ov',
            courseId: null,
            title: 'Tarea vencida',
            type: 'TAREA',
            dueDate: '2026-12-01T15:00:00Z',
            endDate: null,
            allDay: false,
            priority: 'ALTA',
            status: 'COMPLETADA',
            overdue: false,
            completedAt: '2026-12-23T18:00:00Z',
          },
          response: { status: 200, ok: true },
        });
      }
      return Promise.resolve({
        data: {
          id: 'act-ov',
          courseId: null,
          title: 'Tarea vencida',
          type: 'TAREA',
          dueDate: '2026-12-01T15:00:00Z',
          endDate: null,
          allDay: false,
          priority: 'ALTA',
          status: 'PENDIENTE',
          overdue: true,
          completedAt: null,
        },
        response: { status: 200, ok: true },
      });
    });

    const user = userEvent.setup();
    renderDetail('act-ov');

    expect(await screen.findByText('Atrasada')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Completar' }));
    expect(await screen.findByText('Completada')).toBeInTheDocument();
    expect(screen.queryByText('Atrasada')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reabrir' }));
    expect(await screen.findByText('Atrasada')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });
});
