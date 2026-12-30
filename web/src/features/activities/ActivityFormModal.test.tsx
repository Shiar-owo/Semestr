import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithQueryClient } from '@/test/queryTestUtils';
import { ActivityFormModal } from './ActivityFormModal';
import '@/i18n';

vi.mock('@/lib/api/client', () => ({
  apiClient: {
    GET: vi.fn().mockResolvedValue({
      data: [{ id: 'course-1', name: 'Cálculo II', color: '#2563EB', archived: false }],
      response: { ok: true, status: 200 },
    }),
  },
  parseApiError: (_err: unknown, fallback: string) => fallback,
}));

describe('ActivityFormModal (all_day, range toggle & initial fields)', () => {
  const onClose = vi.fn();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hides range toggle and end time input when all-day checkbox is checked', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ActivityFormModal
        open
        activity={null}
        timeZone="America/Lima"
        submitError={null}
        isSubmitting={false}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByLabelText(/Definir rango horario/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Fecha y hora de fin/)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/Todo el día/));

    expect(screen.queryByLabelText(/Definir rango horario/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Fecha y hora de fin/)).not.toBeInTheDocument();
  });

  it('switches label to start/end when range toggle is checked and blocks end_date < due_date (RN-08)', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ActivityFormModal
        open
        activity={null}
        timeZone="America/Lima"
        submitError={null}
        isSubmitting={false}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/Título/), 'Examen parcial');
    await user.click(screen.getByLabelText(/Definir rango horario/));

    const startInput = screen.getByLabelText(/Fecha y hora de inicio/);
    await user.clear(startInput);
    await user.type(startInput, '2026-12-14T12:00');
    const endInput = screen.getByLabelText(/Fecha y hora de fin/);
    await user.clear(endInput);
    await user.type(endInput, '2026-12-14T10:00');

    await user.click(screen.getByRole('button', { name: 'Crear actividad' }));

    expect(
      await screen.findByText('La fecha de fin debe ser igual o posterior a la fecha de entrega'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid exam range 10:00-12:00', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ActivityFormModal
        open
        activity={null}
        timeZone="America/Lima"
        submitError={null}
        isSubmitting={false}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/Título/), 'Examen final');
    await user.click(screen.getByLabelText(/Definir rango horario/));

    const startInput = screen.getByLabelText(/Fecha y hora de inicio/);
    await user.clear(startInput);
    await user.type(startInput, '2026-12-14T10:00');
    const endInput = screen.getByLabelText(/Fecha y hora de fin/);
    await user.clear(endInput);
    await user.type(endInput, '2026-12-14T12:00');

    await user.click(screen.getByRole('button', { name: 'Crear actividad' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      title: 'Examen final',
      allDay: false,
      dueDateLocal: '2026-12-14T10:00',
      endDateLocal: '2026-12-14T12:00',
    });
  });

  it('shows primary fields (title, date, all-day, course, description) and hides secondary fields inside Más detalles', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ActivityFormModal
        open
        activity={null}
        initialMode="quick"
        timeZone="America/Lima"
        submitError={null}
        isSubmitting={false}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Nueva actividad' })).toBeInTheDocument();
    const courseTrigger = screen.getByLabelText(/Curso/);
    expect(screen.getByLabelText(/Todo el día/)).toBeInTheDocument();
    expect(courseTrigger).toBeInTheDocument();
    expect(screen.getByLabelText(/Descripción/)).toBeInTheDocument();

    expect(screen.queryByLabelText(/Definir rango horario/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Tipo/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Prioridad/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Recordatorio/)).not.toBeInTheDocument();

    const detailsToggle = screen.getByRole('button', { name: /Más detalles/i });
    expect(detailsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(detailsToggle).toHaveTextContent('Tarea · Media');

    await user.type(screen.getByLabelText(/Título/), 'Leer capítulo 5');
    await user.click(courseTrigger);
    const calcOption = await screen.findByRole('option', { name: 'Cálculo II' });
    expect(calcOption).toHaveAttribute('data-course-color', '#2563EB');
    await user.click(calcOption);
    expect(screen.getByTestId('course-select-selected-color')).toHaveAttribute(
      'data-course-color',
      '#2563EB',
    );
    await user.type(screen.getByLabelText(/Descripción/), 'Secciones 5.1 y 5.2');
    await user.click(screen.getByRole('button', { name: 'Crear actividad' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      title: 'Leer capítulo 5',
      courseId: 'course-1',
      description: 'Secciones 5.1 y 5.2',
    });
    expect(onSubmit.mock.calls[0][1]).toEqual({ quickMode: true });

    await user.click(detailsToggle);
    expect(screen.getByRole('button', { name: /Ocultar detalles/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByLabelText(/Definir rango horario/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tipo/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Prioridad/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Recordatorio/)).toBeInTheDocument();
  });

  it('displays live date previews honoring user dateFormat for due date and end date', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ActivityFormModal
        open
        activity={null}
        timeZone="America/Lima"
        dateFormat="WEEKDAY_LONG"
        submitError={null}
        isSubmitting={false}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    const dueInput = screen.getByLabelText(/Fecha y hora de entrega/);
    await user.clear(dueInput);
    await user.type(dueInput, '2026-12-14T10:00');
    expect(screen.getByTestId('activity-due-date-preview')).toHaveTextContent(/Lunes.*14.*10:00/);

    await user.click(screen.getByLabelText(/Definir rango horario/));
    const endInput = screen.getByLabelText(/Fecha y hora de fin/);
    await user.clear(endInput);
    await user.type(endInput, '2026-12-14T12:00');
    expect(screen.getByTestId('activity-end-date-preview')).toHaveTextContent(/Lunes.*14.*12:00/);
  });
});
