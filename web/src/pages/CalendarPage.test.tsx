import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import { CalendarPage } from './CalendarPage';

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Lucía Paredes',
      email: 'lucia@universidad.edu.pe',
      timezone: 'America/Lima',
      dateFormat: 'WEEKDAY_LONG',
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

const SAMPLE_COURSES: CourseDto[] = [
  { id: 'c-1', name: 'Cálculo II', color: '#2563EB', archived: false },
];

const todayIso = new Date().toISOString();
const SAMPLE_ACTIVITIES: ActivityDto[] = [
  {
    id: 'act-1',
    courseId: 'c-1',
    title: 'Examen parcial Cálculo',
    description: 'Temas 1 al 4',
    type: 'EXAMEN',
    priority: 'ALTA',
    status: 'PENDIENTE',
    dueDate: todayIso,
    endDate: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
    allDay: false,
    overdue: false,
  },
  {
    id: 'act-2',
    courseId: null,
    title: 'Trámite sin curso',
    type: 'OTRO',
    priority: 'MEDIA',
    status: 'PENDIENTE',
    dueDate: todayIso,
    allDay: true,
    overdue: false,
  },
];

function renderCalendar() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const router = createMemoryRouter(
    [
      { path: '/calendar', element: <CalendarPage /> },
      { path: '/profile', element: <div>Perfil ICS</div> },
      { path: '/activities/:id', element: <div>Detalle completo</div> },
    ],
    { initialEntries: ['/calendar'] },
  );
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('CalendarPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockImplementation((path: string) => {
      if (path === '/courses') {
        return Promise.resolve({
          data: SAMPLE_COURSES,
          response: { ok: true, status: 200 },
        });
      }
      if (path === '/activities') {
        return Promise.resolve({
          data: {
            content: SAMPLE_ACTIVITIES,
            page: 0,
            size: 100,
            totalElements: SAMPLE_ACTIVITIES.length,
            totalPages: 1,
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: null, error: { message: 'Not found' } });
    });
  });

  it('fetches activities by visible from/to range and renders course legend (CA-05, VIS-03)', async () => {
    renderCalendar();

    await waitFor(() => {
      const activityCalls = mockGet.mock.calls.filter(([path]) => path === '/activities');
      expect(activityCalls.length).toBeGreaterThanOrEqual(1);
      const query = activityCalls[0][1]?.params?.query;
      expect(query.from).toBeTruthy();
      expect(query.to).toBeTruthy();
      expect(query.include_archived_courses).toBe(false);
    });

    expect(await screen.findByText('Cálculo II')).toBeInTheDocument();
    expect(screen.getByText('Sin curso')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Enlace ICS' })).toHaveAttribute('href', '/profile#ics');
    expect(document.querySelector('.semestr-cal-cell--today')).toBeInTheDocument();
    expect(document.querySelector('.semestr-cal-day-num--today')).toBeInTheDocument();
  });

  it('places prev/next arrows flanking the month title and keeps Hoy separate', async () => {
    renderCalendar();

    const rangeNav = await screen.findByTestId('calendar-range-nav');
    expect(within(rangeNav).getByRole('button', { name: 'Anterior' })).toBeInTheDocument();
    expect(within(rangeNav).getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(within(rangeNav).getByRole('button', { name: 'Siguiente' })).toBeInTheDocument();
    expect(within(rangeNav).queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument();
    const todayBtn = screen.getByRole('button', { name: 'Hoy' });
    expect(todayBtn).toBeInTheDocument();
    expect(todayBtn).toHaveClass('bg-brand-600', 'dark:bg-brand-500', 'text-white');
  });

  it('switches modes (Semana / Día) and navigates ranges triggering new from/to queries (CA-05)', async () => {
    const user = userEvent.setup();
    renderCalendar();

    await waitFor(() => {
      expect(mockGet.mock.calls.filter(([path]) => path === '/activities').length).toBeGreaterThanOrEqual(1);
    });
    const firstRange = mockGet.mock.calls.find(([path]) => path === '/activities')?.[1]?.params?.query;

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() => {
      const calls = mockGet.mock.calls.filter(([path]) => path === '/activities');
      const lastRange = calls[calls.length - 1]?.[1]?.params?.query;
      expect(lastRange.from).not.toBe(firstRange.from);
    });

    await user.click(screen.getByRole('button', { name: 'Semana' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Semana' })).toHaveAttribute('aria-pressed', 'true');
    });

    await user.click(screen.getByRole('button', { name: 'Día' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Día' })).toHaveAttribute('aria-pressed', 'true');
    });
  });

  it('opens activity detail panel from day list and completes and deletes activity (VIS-04)', async () => {
    mockPost.mockResolvedValue({
      data: {
        ...SAMPLE_ACTIVITIES[0],
        status: 'COMPLETADA',
        completedAt: new Date().toISOString(),
      },
      response: { ok: true, status: 200 },
    });
    mockDelete.mockResolvedValue({
      response: { ok: true, status: 204 },
    });

    const user = userEvent.setup();
    renderCalendar();

    const dayPanel = await screen.findByRole('complementary');
    const dayActivityBtn = await within(dayPanel).findByRole('button', {
      name: /^Examen parcial Cálculo/i,
    });
    await user.click(dayActivityBtn);

    expect(await screen.findByText('Temas 1 al 4')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver página completa' })).toHaveAttribute(
      'href',
      '/activities/act-1',
    );

    await user.click(screen.getByRole('button', { name: 'Completar' }));
    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/complete', {
        params: { path: { id: 'act-1' } },
      });
    });

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/activities/{id}', {
        params: { path: { id: 'act-1' } },
      });
    });
  });

  it('opens create modal pre-filled with selected day when clicking Nueva actividad in day panel', async () => {
    const user = userEvent.setup();
    renderCalendar();

    const createBtn = await screen.findByRole('button', { name: 'Nueva actividad' });
    await user.click(createBtn);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    const dueInput = screen.getByLabelText(/Fecha y hora de entrega/i) as HTMLInputElement;
    expect(dueInput.value).toMatch(/^\d{4}-\d{2}-\d{2}T23:59$/);
  });
});
