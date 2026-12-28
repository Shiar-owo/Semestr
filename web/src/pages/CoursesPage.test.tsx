import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { AuthProvider } from '@/features/auth/AuthContext';
import { apiClient } from '@/lib/api/client';
import type { CourseDto } from '@/lib/api/schema';
import { createTestQueryClient } from '@/test/queryTestUtils';

const SAMPLE_COURSES: CourseDto[] = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    name: 'Cálculo II',
    code: 'MAT-201',
    professor: 'Dr. Juan Pérez',
    period: '2026-II',
    description: 'Cálculo multivariable e integrales múltiples',
    color: '#2563EB',
    archived: false,
  },
  {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    name: 'Física I',
    code: 'FIS-101',
    professor: null,
    period: '2026-II',
    description: null,
    color: '#059669',
    archived: false,
  },
];

function seedSession() {
  window.localStorage.setItem(
    'semestr.auth.session',
    JSON.stringify({
      accessToken: 'jwt-123',
      tokenType: 'Bearer',
      expiresInSeconds: 900,
      refreshToken: 'refresh-123',
      user: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Lucía Paredes',
        email: 'lucia@universidad.edu.pe',
        timezone: 'America/Lima',
        educationLevel: null,
        defaultReminderMinutes: null,
      },
    }),
  );
}

function renderCoursesPage() {
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: ['/courses'],
  });
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <RouterProvider router={memoryRouter} />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('CoursesPage (CUR-01, CUR-02)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    seedSession();
  });

  it('renders fetched courses and empty state when list is empty', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValueOnce({
      data: SAMPLE_COURSES,
      response: new Response(null, { status: 200 }),
    } as never);

    const { unmount } = renderCoursesPage();

    expect(await screen.findByText('Cálculo II')).toBeInTheDocument();
    expect(screen.getByText('MAT-201')).toBeInTheDocument();
    expect(screen.getByText('Dr. Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('Cálculo multivariable e integrales múltiples')).toBeInTheDocument();
    expect(screen.getAllByText('2026-II')).toHaveLength(2);
    expect(screen.getByText('Física I')).toBeInTheDocument();
    unmount();

    vi.spyOn(apiClient, 'GET').mockResolvedValueOnce({
      data: [],
      response: new Response(null, { status: 200 }),
    } as never);

    renderCoursesPage();
    expect(await screen.findByText('Aún no tienes cursos')).toBeInTheDocument();
  });

  it('creates a course via modal with selected color swatch', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: [],
      response: new Response(null, { status: 200 }),
    } as never);

    const created: CourseDto = {
      id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      name: 'Estructuras de Datos',
      code: 'INF-204',
      professor: 'Mg. Rosa Díaz',
      period: '2026-II',
      description: 'Árboles, grafos y complejidad',
      color: '#7C3AED',
      archived: false,
    };
    const postSpy = vi.spyOn(apiClient, 'POST').mockResolvedValue({
      data: created,
      response: new Response(null, { status: 201 }),
    } as never);

    const user = userEvent.setup();
    renderCoursesPage();

    await screen.findByText('Aún no tienes cursos');
    await user.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Nuevo curso' }),
    );

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nombre del curso'), 'Estructuras de Datos');
    await user.type(within(dialog).getByLabelText('Código'), 'INF-204');
    await user.type(within(dialog).getByLabelText('Período informativo'), '2026-II');
    await user.type(within(dialog).getByLabelText('Profesor'), 'Mg. Rosa Díaz');
    const descriptionInput = within(dialog).getByLabelText('Descripción');
    expect(descriptionInput.closest('div')?.querySelector('label')).not.toHaveAttribute('data-required');
    await user.type(descriptionInput, 'Árboles, grafos y complejidad');
    await user.click(within(dialog).getByRole('button', { name: 'Violeta' }));
    await user.click(within(dialog).getByRole('button', { name: 'Crear curso' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/courses', {
        body: {
          name: 'Estructuras de Datos',
          code: 'INF-204',
          professor: 'Mg. Rosa Díaz',
          period: '2026-II',
          description: 'Árboles, grafos y complejidad',
          color: '#7C3AED',
        },
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Curso creado correctamente.');
    expect(screen.getByText('Estructuras de Datos')).toBeInTheDocument();
  });

  it('validates required course name client-side without calling POST', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: [],
      response: new Response(null, { status: 200 }),
    } as never);
    const postSpy = vi.spyOn(apiClient, 'POST');

    const user = userEvent.setup();
    renderCoursesPage();

    await screen.findByText('Aún no tienes cursos');
    await user.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Nuevo curso' }),
    );
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Crear curso' }));

    expect(await screen.findByText('El nombre del curso es obligatorio')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('edits a course and clears optional code with explicit null', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: SAMPLE_COURSES,
      response: new Response(null, { status: 200 }),
    } as never);

    const updated: CourseDto = {
      ...SAMPLE_COURSES[0],
      name: 'Cálculo Vectorial',
      code: null,
      description: null,
    };
    const patchSpy = vi.spyOn(apiClient, 'PATCH').mockResolvedValue({
      data: updated,
      response: new Response(null, { status: 200 }),
    } as never);

    const user = userEvent.setup();
    renderCoursesPage();

    await screen.findByText('Cálculo II');
    await user.click(screen.getByRole('button', { name: 'Editar Cálculo II' }));

    const dialog = screen.getByRole('dialog');
    const nameInput = within(dialog).getByLabelText('Nombre del curso');
    const codeInput = within(dialog).getByLabelText('Código');
    const descriptionInput = within(dialog).getByLabelText('Descripción');
    await user.clear(nameInput);
    await user.type(nameInput, 'Cálculo Vectorial');
    await user.clear(codeInput);
    await user.clear(descriptionInput);
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/courses/{id}', {
        params: { path: { id: SAMPLE_COURSES[0].id } },
        body: {
          name: 'Cálculo Vectorial',
          code: null,
          professor: 'Dr. Juan Pérez',
          period: '2026-II',
          description: null,
          color: '#2563EB',
        },
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Curso actualizado correctamente.');
    expect(screen.getByText('Cálculo Vectorial')).toBeInTheDocument();
    expect(screen.queryByText('MAT-201')).not.toBeInTheDocument();
  });

  it('deletes a course via confirmation modal', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: SAMPLE_COURSES,
      response: new Response(null, { status: 200 }),
    } as never);
    const deleteSpy = vi.spyOn(apiClient, 'DELETE').mockResolvedValue({
      response: new Response(null, { status: 204 }),
    } as never);

    const user = userEvent.setup();
    renderCoursesPage();

    await screen.findByText('Física I');
    await user.click(screen.getByRole('button', { name: 'Eliminar Física I' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Física I/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Sí, eliminar' }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/courses/{id}', {
        params: {
          path: { id: SAMPLE_COURSES[1].id },
          query: { activityAction: 'UNLINK' },
        },
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Curso eliminado correctamente.');
    expect(screen.queryByText('Física I')).not.toBeInTheDocument();
  });

  it('deletes a course with DELETE activity strategy when selected (CUR-04)', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      data: SAMPLE_COURSES,
      response: new Response(null, { status: 200 }),
    } as never);
    const deleteSpy = vi.spyOn(apiClient, 'DELETE').mockResolvedValue({
      response: new Response(null, { status: 204 }),
    } as never);

    const user = userEvent.setup();
    renderCoursesPage();

    await screen.findByText('Cálculo II');
    await user.click(screen.getByRole('button', { name: 'Eliminar Cálculo II' }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: /Eliminar también sus actividades/i }));
    await user.click(within(dialog).getByRole('button', { name: 'Sí, eliminar' }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/courses/{id}', {
        params: {
          path: { id: SAMPLE_COURSES[0].id },
          query: { activityAction: 'DELETE' },
        },
      });
    });
  });

  it('archives an active course and restores an archived course via tabs (CA-06)', async () => {
    const archivedCourse: CourseDto = {
      ...SAMPLE_COURSES[0],
      archived: true,
    };

    const getSpy = vi.spyOn(apiClient, 'GET').mockImplementation((async (_path: unknown, options: unknown) => {
      const archived = (options as { params?: { query?: { archived?: boolean } } } | undefined)
        ?.params?.query?.archived;
      return {
        data: archived ? [archivedCourse] : SAMPLE_COURSES,
        response: new Response(null, { status: 200 }),
      };
    }) as never);

    const patchSpy = vi.spyOn(apiClient, 'PATCH').mockImplementation((async (_path: unknown, options: unknown) => {
      const archived = (options as { body?: { archived?: boolean } }).body?.archived;
      return {
        data: { ...SAMPLE_COURSES[0], archived: Boolean(archived) },
        response: new Response(null, { status: 200 }),
      };
    }) as never);

    const user = userEvent.setup();
    renderCoursesPage();

    await screen.findByText('Cálculo II');
    expect(getSpy).toHaveBeenCalledWith('/courses', { params: { query: { archived: false } } });

    await user.click(screen.getByRole('button', { name: 'Archivar Cálculo II' }));
    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/courses/{id}', {
        params: { path: { id: SAMPLE_COURSES[0].id } },
        body: { archived: true },
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Curso archivado. Sus actividades se conservan intactas.',
    );
    expect(screen.queryByText('Cálculo II')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Archivados' }));
    expect(await screen.findByText('Cálculo II')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/courses', { params: { query: { archived: true } } });

    await user.click(screen.getByRole('button', { name: 'Restaurar Cálculo II' }));
    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/courses/{id}', {
        params: { path: { id: SAMPLE_COURSES[0].id } },
        body: { archived: false },
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Curso restaurado correctamente.');
    expect(screen.getByText('No tienes cursos archivados')).toBeInTheDocument();
  });

  it('shows server error alert when loading courses fails', async () => {
    vi.spyOn(apiClient, 'GET').mockResolvedValue({
      error: {
        timestamp: '2026-12-22T16:00:00Z',
        status: 500,
        error: 'INTERNAL_ERROR',
        message: 'Error temporal del servidor',
        path: '/api/v1/courses',
      },
      response: new Response(null, { status: 500 }),
    } as never);

    renderCoursesPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Error temporal del servidor');
  });
});
