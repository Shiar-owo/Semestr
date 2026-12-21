import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/router';
import { apiClient } from '@/lib/api/client';

function renderRegisterPage() {
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: ['/register'],
  });
  return render(<RouterProvider router={memoryRouter} />);
}

describe('RegisterPage (AUT-01, AUT-08, CA-12)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Spanish registration form fields and checkboxes', () => {
    renderRegisterPage();

    expect(screen.getByRole('heading', { name: 'Crear cuenta en Semestr' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre completo')).toBeInTheDocument();
    expect(screen.getByLabelText('Correo electrónico')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirmar contraseña')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Acepto los términos de uso y la política de privacidad de Semestr.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Confirmo que tengo al menos 18 años.')).toBeInTheDocument();
  });

  it('blocks submission and shows Spanish messages when terms or 18+ age are unchecked (CA-12)', async () => {
    const postSpy = vi.spyOn(apiClient, 'POST');
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('Nombre completo'), 'Ana Torres');
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@universidad.edu.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'ClaveSegura123');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText('Debes aceptar los términos de uso y la política de privacidad'),
    ).toBeInTheDocument();
    expect(screen.getByText('Debes confirmar que tienes al menos 18 años')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('validates matching passwords before calling the API', async () => {
    const postSpy = vi.spyOn(apiClient, 'POST');
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('Nombre completo'), 'Ana Torres');
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@universidad.edu.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'OtraClave456');
    await user.click(
      screen.getByLabelText('Acepto los términos de uso y la política de privacidad de Semestr.'),
    );
    await user.click(screen.getByLabelText('Confirmo que tengo al menos 18 años.'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('submits valid registration and displays confirmation state', async () => {
    const postSpy = vi.spyOn(apiClient, 'POST').mockResolvedValue({
      data: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Lucía Paredes',
        email: 'lucia@universidad.edu.pe',
        timezone: 'America/Lima',
        educationLevel: null,
        defaultReminderMinutes: null,
        createdAt: '2026-12-21T17:00:00Z',
      },
      response: new Response(null, { status: 201 }),
    } as never);

    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('Nombre completo'), 'Lucía Paredes');
    await user.type(screen.getByLabelText('Correo electrónico'), 'lucia@universidad.edu.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'MiClaveSegura123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'MiClaveSegura123');
    await user.click(
      screen.getByLabelText('Acepto los términos de uso y la política de privacidad de Semestr.'),
    );
    await user.click(screen.getByLabelText('Confirmo que tengo al menos 18 años.'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/register', {
        body: {
          name: 'Lucía Paredes',
          email: 'lucia@universidad.edu.pe',
          password: 'MiClaveSegura123',
          termsAccepted: true,
          minimumAgeConfirmed: true,
        },
      });
    });

    expect(await screen.findByText('¡Cuenta creada con éxito!')).toBeInTheDocument();
  });

  it('displays server 409 conflict message in Spanish', async () => {
    vi.spyOn(apiClient, 'POST').mockResolvedValue({
      error: {
        timestamp: '2026-12-21T17:00:00Z',
        status: 409,
        error: 'CONFLICT',
        message: 'Ya existe una cuenta registrada con este correo',
        path: '/api/v1/auth/register',
      },
      response: new Response(null, { status: 409 }),
    } as never);

    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('Nombre completo'), 'Lucía Paredes');
    await user.type(screen.getByLabelText('Correo electrónico'), 'lucia@universidad.edu.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'MiClaveSegura123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'MiClaveSegura123');
    await user.click(
      screen.getByLabelText('Acepto los términos de uso y la política de privacidad de Semestr.'),
    );
    await user.click(screen.getByLabelText('Confirmo que tengo al menos 18 años.'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText('Ya existe una cuenta registrada con este correo'),
    ).toBeInTheDocument();
  });
});
