import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
const mockPatch = vi.fn();
const mockDelete = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiClient: {
    GET: (...args: unknown[]) => mockGet(...args),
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
  return render(<RouterProvider router={router} />);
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
    expect(screen.getByText('Cálculo II')).toBeInTheDocument();
    expect(screen.getByText('Capítulos 4 y 5')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const titleInput = await screen.findByLabelText(/Título/);
    await user.clear(titleInput);
    await user.type(titleInput, 'Examen parcial');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByRole('heading', { name: 'Examen parcial' })).toBeInTheDocument();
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
});
