import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeContext';
import { THEME_STORAGE_KEY } from './themeStorage';
import { ThemeToggleButton } from './ThemeToggleButton';

function ThemeProbe() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-pref">{theme}</span>
      <span data-testid="theme-resolved">{resolvedTheme}</span>
      <button type="button" onClick={() => setTheme('dark')}>
        Usar oscuro
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        Usar claro
      </button>
      <ThemeToggleButton />
    </div>
  );
}

describe('ThemeContext & ThemeToggleButton (SMTR-171)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    delete document.documentElement.dataset.theme;
  });

  it('defaults to system preference and updates document class and localStorage', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-pref')).toHaveTextContent('system');

    await user.click(screen.getByRole('button', { name: 'Usar oscuro' }));
    expect(screen.getByTestId('theme-pref')).toHaveTextContent('dark');
    expect(screen.getByTestId('theme-resolved')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Usar claro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('toggles theme using ThemeToggleButton with accessible Spanish label', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggleButton />
      </ThemeProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Cambiar a modo oscuro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByRole('button', { name: 'Cambiar a modo claro' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cambiar a modo claro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
