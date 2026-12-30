import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/test/queryTestUtils';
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

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiClient: {
    GET: (...args: unknown[]) => mockGet(...args),
    POST: (...args: unknown[]) => mockPost(...args),
  },
  parseApiError: (_err: unknown, fallback: string) => fallback,
}));

describe('QuickCaptureBar (ACT-10)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({
      data: [{ id: 'course-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
      response: { ok: true, status: 200 },
    });
  });

  it('submits minimal payload with optional course and shows detail link', async () => {
    mockPost.mockResolvedValue({
      data: {
        id: 'act-quick-1',
        courseId: 'course-1',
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
      <QueryClientProvider client={createTestQueryClient()}>
        <MemoryRouter>
          <QuickCaptureBar />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Agregar actividad rápida')).toBeInTheDocument();
    expect(screen.queryByText('Atajo: N')).not.toBeInTheDocument();

    const titleInput = screen.getByPlaceholderText('Ej. Informe de laboratorio');
    const courseTrigger = screen.getByRole('combobox', { name: 'Curso' });
    const dueInput = screen.getByLabelText('Fecha y hora de entrega');
    await user.type(titleInput, 'Informe de laboratorio');
    await user.click(courseTrigger);
    const calcOption = await screen.findByRole('option', { name: 'Cálculo II' });
    expect(calcOption).toHaveAttribute('data-course-color', '#2563EB');
    await user.click(calcOption);
    expect(screen.getByTestId('course-select-selected-color')).toHaveAttribute(
      'data-course-color',
      '#2563EB',
    );
    await user.clear(dueInput);
    await user.type(dueInput, '2026-12-30T23:59');
    expect(screen.getByTestId('quick-capture-date-preview')).toHaveTextContent(
      /Miércoles.*30.*23:59/,
    );
    await user.click(screen.getByRole('button', { name: 'Agregar actividad' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities', {
        body: {
          title: 'Informe de laboratorio',
          dueDate: '2026-12-31T04:59:00.000Z',
          courseId: 'course-1',
        },
      });
    });

    expect(await screen.findByText('Ver detalle')).toHaveAttribute('href', '/activities/act-quick-1');
    expect(titleInput).toHaveValue('');
    expect(courseTrigger).toHaveTextContent('Sin curso asignado');
  });

  it('shows validation error when title is empty', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <MemoryRouter>
          <QuickCaptureBar />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Agregar actividad' }));

    expect(await screen.findByText('El título de la actividad es obligatorio')).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });
});
