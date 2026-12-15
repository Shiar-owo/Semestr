import { Calendar, CheckSquare, BookOpen, ListTodo, Plus } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_TIMEZONE } from '@/lib/date/utc';

const NAV_ITEMS = [
  { to: '/', key: 'nav.today', icon: CheckSquare, end: true },
  { to: '/agenda', key: 'nav.agenda', icon: ListTodo, end: false },
  { to: '/calendar', key: 'nav.calendar', icon: Calendar, end: false },
  { to: '/courses', key: 'nav.courses', icon: BookOpen, end: false },
] as const;

export function AppShell() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex bg-surface-canvas text-text-primary">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-60 flex-col bg-surface-card border-r border-border-subtle p-4 gap-6">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-lg bg-brand-600 text-white grid place-items-center font-bold">
            S
          </div>
          <div>
            <div className="font-bold text-base leading-tight">{t('app.name')}</div>
            <div className="text-xs text-text-muted font-mono">{DEFAULT_TIMEZONE}</div>
          </div>
        </div>

        <nav aria-label="Navegación principal" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, key, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-semibold'
                    : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t(key)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto rounded-xl bg-surface-subtle p-3 text-xs text-text-muted">
          {t('app.timezoneLabel', { timezone: DEFAULT_TIMEZONE })}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="bg-surface-card border-b border-border-subtle px-4 lg:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="lg:hidden font-bold text-lg text-brand-600">{t('app.name')}</div>
          <div className="hidden lg:block text-xs text-text-muted">{t('app.tagline')}</div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('nav.newActivity')}</span>
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Bottom Nav Móvil */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-surface-card border-t border-border-subtle grid grid-cols-4 py-1.5"
      >
        {NAV_ITEMS.map(({ to, key, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                isActive ? 'text-brand-600' : 'text-text-muted'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{t(key)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
