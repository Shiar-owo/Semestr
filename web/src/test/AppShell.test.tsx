import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/router';

describe('AppShell & i18n navigation', () => {
  it('renders Spanish navigation and allows switching views', async () => {
    const user = userEvent.setup();
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/'],
    });

    render(<RouterProvider router={memoryRouter} />);

    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva actividad' })).toBeInTheDocument();

    const agendaLinks = screen.getAllByRole('link', { name: 'Agenda' });
    await user.click(agendaLinks[0]);

    expect(screen.getByRole('heading', { name: 'Agenda' })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Buscar por título o descripción...'),
    ).toBeInTheDocument();
  });
});
