import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityDto, CourseDto, TodayActivitiesResponseDto } from '@/lib/api/schema';
import { TodayPage } from './TodayPage';

let mockTimeZone = 'America/Lima';

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Lucía Paredes',
      email: 'lucia@universidad.edu.pe',
      timezone: mockTimeZone,
      dateFormat: 'WEEKDAY_LONG',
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
  { id: 'c-1', name: 'Física II', color: '#059669', archived: false },
];

const OVERDUE_ITEM: ActivityDto = {
  id: 'act-over-1',
  courseId: 'c-1',
  title: 'Práctica atrasada',
  type: 'TAREA',
  priority: 'ALTA',
  status: 'PENDIENTE',
  dueDate: '2026-12-25T15:00:00Z',
  allDay: false,
  overdue: true,
};

const TODAY_ITEM: ActivityDto = {
  id: 'act-today-1',
  courseId: null,
  title: 'Lectura para hoy',
  type: 'OTRO',
  priority: 'MEDIA',
  status: 'PENDIENTE',
  dueDate: '2026-12-26T22:00:00Z',
  allDay: false,
  overdue: false,
};

const SAMPLE_TODAY: TodayActivitiesResponseDto = {
  timezone: 'America/Lima',
  date: '2026-12-26',
  weekStart: '2026-12-21T05:00:00Z',
  weekEnd: '2026-12-28T05:00:00Z',
  summary: {
    pendingCount: 7,
    todayCount: 1,
    overdueCount: 1,
    completedThisWeekCount: 4,
  },
  overdue: [OVERDUE_ITEM],
  today: [TODAY_ITEM],
};

function renderToday() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const router = createMemoryRouter(
    [
      { path: '/', element: <TodayPage /> },
      { path: '/agenda', element: <div>Agenda</div> },
      { path: '/completed', element: <div>Completadas</div> },
      { path: '/activities/:id', element: <div>Detalle</div> },
    ],
    { initialEntries: ['/'] },
  );
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('TodayPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTimeZone = 'America/Lima';
    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: SAMPLE_TODAY,
          response: { ok: true, status: 200 },
        });
      }
      if (path === '/courses') {
        return Promise.resolve({
          data: SAMPLE_COURSES,
          response: { ok: true, status: 200 },
        });
      }
      if (path === '/activities') {
        return Promise.resolve({
          data: {
            content: [],
            page: 0,
            size: 5,
            totalElements: 0,
            totalPages: 0,
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: null, error: { message: 'Not found' } });
    });
  });

  it('fetches /activities/today, highlights Para hoy, and also suggests upcoming items below (CA-09, VIS-08)', async () => {
    const upcomingTomorrow: ActivityDto = {
      id: 'act-up-with-today',
      courseId: 'c-1',
      title: 'Resumen para mañana',
      type: 'TAREA',
      priority: 'MEDIA',
      status: 'PENDIENTE',
      dueDate: '2026-12-27T20:00:00Z',
      allDay: false,
      overdue: false,
    };

    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: SAMPLE_TODAY,
          response: { ok: true, status: 200 },
        });
      }
      if (path === '/activities') {
        return Promise.resolve({
          data: {
            content: [upcomingTomorrow],
            page: 0,
            size: 5,
            totalElements: 1,
            totalPages: 1,
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({
        data: SAMPLE_COURSES,
        response: { ok: true, status: 200 },
      });
    });

    renderToday();

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/activities/today', {
        params: { query: { include_archived_courses: false } },
      });
    });

    expect(await screen.findByTestId('summary-overdue-count')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-today-count')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-pending-count')).toHaveTextContent('7');
    expect(screen.getByTestId('summary-completed-week-count')).toHaveTextContent('4');

    const overdueSection = screen.getByRole('region', { name: 'Atrasadas' });
    const todaySection = screen.getByRole('region', { name: 'Para hoy' });
    const upcomingSection = await screen.findByRole('region', { name: 'Próximas para adelantar' });

    expect(todaySection).toHaveAttribute('data-highlighted', 'true');
    expect(within(overdueSection).getByText('Práctica atrasada')).toBeInTheDocument();
    expect(within(overdueSection).getByText('Física II')).toBeInTheDocument();
    expect(within(todaySection).getByText('Lectura para hoy')).toBeInTheDocument();
    expect(within(todaySection).getByText('Hoy')).toBeInTheDocument();
    expect(
      within(upcomingSection).getByText(
        'Cuando termines lo de hoy, puedes ir avanzando con tus próximas entregas.',
      ),
    ).toBeInTheDocument();
    expect(within(upcomingSection).getByText('Resumen para mañana')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver agenda completa' })).not.toBeInTheDocument();
    expect(
      within(upcomingSection).getByRole('link', { name: 'Ver todas en Agenda' }),
    ).toHaveAttribute('href', '/agenda');
    expect(
      screen.getByText('Completadas esta semana').closest('a'),
    ).toHaveAttribute('href', '/agenda?tab=completed');

    // Order: Atrasadas -> Para hoy -> Próximas para adelantar
    expect(
      overdueSection.compareDocumentPosition(todaySection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      todaySection.compareDocumentPosition(upcomingSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('does not query upcoming activities when pendingCount equals overdue + today', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            ...SAMPLE_TODAY,
            summary: {
              pendingCount: 2,
              todayCount: 1,
              overdueCount: 1,
              completedThisWeekCount: 4,
            },
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });

    renderToday();

    expect(await screen.findByRole('region', { name: 'Para hoy' })).toBeInTheDocument();
    expect(mockGet.mock.calls.filter(([path]) => path === '/activities')).toHaveLength(0);
    expect(screen.queryByRole('region', { name: 'Próximas para adelantar' })).not.toBeInTheDocument();
  });

  it('renders formatted local date respecting user timezone (RNF-15)', async () => {
    mockTimeZone = 'Asia/Tokyo';
    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            ...SAMPLE_TODAY,
            timezone: 'Asia/Tokyo',
            date: '2026-12-27',
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });

    renderToday();

    const header = screen.getByRole('banner');
    expect(
      await within(header).findByText(/Domingo,\s*27\s+de\s+dic\.\s+de\s+2026/i),
    ).toBeInTheDocument();
  });

  it('completes an activity inline and allows reopening from the feedback toast', async () => {
    mockPost.mockImplementation((path: string) => {
      if (path === '/activities/{id}/complete') {
        return Promise.resolve({
          data: { ...TODAY_ITEM, status: 'COMPLETADA', completedAt: '2026-12-26T21:00:00Z' },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({
        data: { ...TODAY_ITEM, status: 'PENDIENTE', completedAt: null },
        response: { ok: true, status: 200 },
      });
    });

    const user = userEvent.setup();
    renderToday();

    const completeBtn = await screen.findByRole('button', { name: 'Completar Lectura para hoy' });
    await user.click(completeBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/complete', {
        params: { path: { id: 'act-today-1' } },
      });
    });

    const undoBtn = await screen.findByRole('button', { name: 'Reabrir' });
    await user.click(undoBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/reopen', {
        params: { path: { id: 'act-today-1' } },
      });
    });
  });

  it('renders empty state CTA and opens quick create modal pre-filled with today date', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            ...SAMPLE_TODAY,
            summary: { pendingCount: 0, todayCount: 0, overdueCount: 0, completedThisWeekCount: 2 },
            overdue: [],
            today: [],
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });

    const user = userEvent.setup();
    renderToday();

    expect(
      await screen.findByText('Día despejado. No tienes entregas pendientes para hoy.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nueva actividad' }));
    const dialog = await screen.findByRole('dialog');
    const dueInput = within(dialog).getByLabelText(/Fecha y hora de entrega/i) as HTMLInputElement;
    expect(dueInput.value).toBe('2026-12-26T23:59');
  });

  it('shows Spanish error alert and retries on click', async () => {
    let attempts = 0;
    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        attempts += 1;
        if (attempts === 1) {
          return Promise.resolve({
            data: undefined,
            error: { message: 'Error interno' },
            response: { ok: false, status: 500 },
          });
        }
        return Promise.resolve({ data: SAMPLE_TODAY, response: { ok: true, status: 200 } });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });

    const user = userEvent.setup();
    renderToday();

    expect(
      await screen.findByText('No se pudo cargar tu vista de hoy. Inténtalo nuevamente.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByTestId('summary-overdue-count')).toHaveTextContent('1');
  });

  it('suggests upcoming activities to work ahead when today and overdue are empty', async () => {
    const upcomingTomorrow: ActivityDto = {
      id: 'act-up-1',
      courseId: 'c-1',
      title: 'Avance de laboratorio',
      type: 'TAREA',
      priority: 'ALTA',
      status: 'PENDIENTE',
      dueDate: '2026-12-27T22:00:00Z',
      allDay: false,
      overdue: false,
    };
    const upcomingLater: ActivityDto = {
      id: 'act-up-2',
      courseId: null,
      title: 'Exposición grupal',
      type: 'EXPOSICION',
      priority: 'MEDIA',
      status: 'PENDIENTE',
      dueDate: '2026-12-29T18:00:00Z',
      allDay: false,
      overdue: false,
    };

    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            ...SAMPLE_TODAY,
            summary: { pendingCount: 2, todayCount: 0, overdueCount: 0, completedThisWeekCount: 3 },
            overdue: [],
            today: [],
          },
          response: { ok: true, status: 200 },
        });
      }
      if (path === '/activities') {
        return Promise.resolve({
          data: {
            content: [upcomingTomorrow, upcomingLater],
            page: 0,
            size: 3,
            totalElements: 2,
            totalPages: 1,
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });
    mockPost.mockResolvedValue({
      data: { ...upcomingTomorrow, status: 'COMPLETADA', completedAt: '2026-12-26T20:00:00Z' },
      response: { ok: true, status: 200 },
    });

    const user = userEvent.setup();
    renderToday();

    expect(
      await screen.findByText('Día despejado. No tienes entregas pendientes para hoy.'),
    ).toBeInTheDocument();

    const upcomingSection = await screen.findByRole('region', { name: 'Próximas para adelantar' });
    expect(mockGet).toHaveBeenCalledWith('/activities', {
      params: {
        query: {
          status: 'PENDIENTE',
          from: '2026-12-27T05:00:00.000Z',
          include_archived_courses: false,
          sort: 'dueDate,asc',
          page: 0,
          size: 3,
        },
      },
    });

    expect(within(upcomingSection).getByText('Avance de laboratorio')).toBeInTheDocument();
    expect(within(upcomingSection).getByText('Mañana')).toBeInTheDocument();
    expect(within(upcomingSection).getByText('Física II')).toBeInTheDocument();
    expect(within(upcomingSection).getByText('Exposición grupal')).toBeInTheDocument();
    expect(within(upcomingSection).getByText('En 3 días')).toBeInTheDocument();
    expect(
      within(upcomingSection).getByRole('link', { name: 'Ver todas en Agenda' }),
    ).toHaveAttribute('href', '/agenda');

    await user.click(
      within(upcomingSection).getByRole('button', { name: 'Completar Avance de laboratorio' }),
    );
    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/activities/{id}/complete', {
        params: { path: { id: 'act-up-1' } },
      });
    });
  });

  it('suggests upcoming activities below overdue when today is empty but overdue items exist', async () => {
    const upcomingTomorrow: ActivityDto = {
      id: 'act-up-3',
      courseId: 'c-1',
      title: 'Cuestionario semanal',
      type: 'TAREA',
      priority: 'MEDIA',
      status: 'PENDIENTE',
      dueDate: '2026-12-27T20:00:00Z',
      allDay: false,
      overdue: false,
    };

    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            ...SAMPLE_TODAY,
            summary: { pendingCount: 3, todayCount: 0, overdueCount: 1, completedThisWeekCount: 1 },
            overdue: [OVERDUE_ITEM],
            today: [],
          },
          response: { ok: true, status: 200 },
        });
      }
      if (path === '/activities') {
        return Promise.resolve({
          data: {
            content: [upcomingTomorrow],
            page: 0,
            size: 5,
            totalElements: 1,
            totalPages: 1,
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });

    renderToday();

    const overdueSection = await screen.findByRole('region', { name: 'Atrasadas' });
    const upcomingSection = await screen.findByRole('region', { name: 'Próximas para adelantar' });
    expect(within(upcomingSection).getByText('Cuestionario semanal')).toBeInTheDocument();
    expect(
      overdueSection.compareDocumentPosition(upcomingSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('paginates Para hoy when more than 6 items exist, groups by course, and applies course color styling', async () => {
    const manyTodayItems: ActivityDto[] = Array.from({ length: 8 }, (_, index) => ({
      id: `act-many-${index + 1}`,
      courseId: index % 2 === 0 ? 'c-1' : null,
      title: `Entrega de hoy ${index + 1}`,
      type: 'TAREA',
      priority: 'MEDIA',
      status: 'PENDIENTE',
      dueDate: `2026-12-26T${String(14 + index).padStart(2, '0')}:00:00Z`,
      allDay: false,
      overdue: false,
    }));

    mockGet.mockImplementation((path: string) => {
      if (path === '/activities/today') {
        return Promise.resolve({
          data: {
            ...SAMPLE_TODAY,
            summary: {
              pendingCount: 8,
              todayCount: 8,
              overdueCount: 0,
              completedThisWeekCount: 0,
            },
            overdue: [],
            today: manyTodayItems,
          },
          response: { ok: true, status: 200 },
        });
      }
      return Promise.resolve({ data: SAMPLE_COURSES, response: { ok: true, status: 200 } });
    });

    const user = userEvent.setup();
    renderToday();

    const todaySection = await screen.findByRole('region', { name: 'Para hoy' });

    // Paginación local: 6 en página 1, 2 en página 2
    expect(within(todaySection).getByText('Entrega de hoy 1')).toBeInTheDocument();
    expect(within(todaySection).getByText('Entrega de hoy 6')).toBeInTheDocument();
    expect(within(todaySection).queryByText('Entrega de hoy 7')).not.toBeInTheDocument();
    expect(within(todaySection).getByText('Página 1 de 2 (8 en total)')).toBeInTheDocument();

    // Absorción del color del curso en la card
    const firstCard = within(todaySection).getByText('Entrega de hoy 1').closest('li');
    expect(firstCard).toHaveAttribute('data-course-color', '#059669');
    expect(firstCard?.style.borderLeftColor).toBeTruthy();

    await user.click(within(todaySection).getByRole('button', { name: 'Siguiente' }));
    expect(within(todaySection).getByText('Entrega de hoy 7')).toBeInTheDocument();
    expect(within(todaySection).getByText('Entrega de hoy 8')).toBeInTheDocument();
    expect(within(todaySection).queryByText('Entrega de hoy 1')).not.toBeInTheDocument();
    expect(within(todaySection).getByText('Página 2 de 2 (8 en total)')).toBeInTheDocument();

    await user.click(within(todaySection).getByRole('button', { name: 'Anterior' }));
    expect(within(todaySection).getByText('Entrega de hoy 1')).toBeInTheDocument();

    // Agrupar por curso (con "Sin curso" al final) y permitir plegar/expandir
    await user.click(within(todaySection).getByRole('button', { name: 'Por curso' }));
    const physicsHeading = within(todaySection).getByRole('heading', { level: 3, name: /Física II/i });
    const noCourseHeading = within(todaySection).getByRole('heading', { level: 3, name: /Sin curso/i });
    expect(
      physicsHeading.compareDocumentPosition(noCourseHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(todaySection).getByText('Entrega de hoy 7')).toBeInTheDocument();

    const physicsToggle = within(physicsHeading).getByRole('button', { name: /Física II/i });
    expect(physicsToggle).toHaveAttribute('aria-expanded', 'true');
    const physicsTreeList = within(todaySection).getByText('Entrega de hoy 1').closest('ul');
    expect(physicsTreeList).toHaveClass('course-tree-list');
    const physicsTreeBranch = physicsTreeList?.closest('[data-tree-branch="true"]') as HTMLElement | null;
    expect(physicsTreeBranch).not.toBeNull();
    expect(physicsTreeBranch?.style.getPropertyValue('--tree-color')).toBe('#059669');
    await user.click(physicsToggle);
    expect(physicsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(todaySection).queryByText('Entrega de hoy 1')).not.toBeInTheDocument();
    expect(within(todaySection).getByText('Entrega de hoy 2')).toBeInTheDocument();

    await user.click(physicsToggle);
    expect(physicsToggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(todaySection).getByText('Entrega de hoy 1')).toBeInTheDocument();

    await user.click(within(todaySection).getByRole('button', { name: 'Contraer todo' }));
    expect(physicsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(noCourseHeading).getByRole('button', { name: /Sin curso/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(within(todaySection).queryByText('Entrega de hoy 1')).not.toBeInTheDocument();
    expect(within(todaySection).queryByText('Entrega de hoy 2')).not.toBeInTheDocument();

    await user.click(within(todaySection).getByRole('button', { name: 'Expandir todo' }));
    expect(physicsToggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(todaySection).getByText('Entrega de hoy 1')).toBeInTheDocument();
    expect(within(todaySection).getByText('Entrega de hoy 2')).toBeInTheDocument();

    // Volver a Por hora restaura la paginación
    await user.click(within(todaySection).getByRole('button', { name: 'Por hora' }));
    expect(within(todaySection).getByText('Página 1 de 2 (8 en total)')).toBeInTheDocument();
  });
});
