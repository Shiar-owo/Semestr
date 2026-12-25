import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuickCaptureBar } from './QuickCaptureBar';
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

const mockPost = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiClient: {
    POST: (...args: unknown[]) => mockPost(...args),
  },
  parseApiError: (_err: unknown, fallback: string) => fallback,
}));

describe('QuickCaptureBar (ACT-10)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits minimal payload with only title and dueDate and shows detail link', async () => {
    mockPost.mockResolvedValue({
      data: {
        id: 'act-quick-1',
        title: 'Informe de laboratorio',
        type: 'TAREA',
        priority: 'MEDIA',
        allDay: false,
        status: 'PENDIENTE',
        dueDate: '2026-12-31T04:59:00.000Z',
      },
      response: { ok: true, status: 201 },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <QuickCaptureBar />
      </MemoryRouter>,
    );

    const titleInput = screen.getByPlaceholderText('Ej. Informe de laboratorio');
    const dueInput = screen.getByLabelText('Fecha y hora de entrega');
    await user.type(titleInput, 'Informe de laboratorio');
    await user.clear(dueInput);
    await user.type(dueInput, '2026-12-30T23:59');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities', {
        body: {
          title: 'Informe de laboratorio',
          dueDate: '2026-12-31T04:59:00.000Z',
        },
      });
    });

    expect(await screen.findByText('Ver detalle')).toHaveAttribute('href', '/activities/act-quick-1');
    expect(titleInput).toHaveValue('');
  });

  it('shows validation error when title is empty', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <QuickCaptureBar />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(await screen.findByText('El título de la actividad es obligatorio')).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });
});
