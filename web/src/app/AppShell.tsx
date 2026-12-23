import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  BookOpen,
  ListTodo,
  LogOut,
  Plus,
  UserRound,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ActivityFormModal } from '@/features/activities/ActivityFormModal';
import type { ActivityFormValues } from '@/features/activities/activitySchema';
import { buildActivityPayload } from '@/features/activities/dateTimeInput';
import { useAuth } from '@/features/auth/AuthContext';
import { ThemeToggleButton } from '@/features/theme/ThemeToggleButton';
import { apiClient, parseApiError } from '@/lib/api/client';
import { DEFAULT_TIMEZONE } from '@/lib/date/utc';

const MOBILE_NAV_ITEMS = [
  { to: '/', key: 'nav.today', icon: CheckSquare, end: true },
  { to: '/agenda', key: 'nav.agenda', icon: ListTodo, end: false },
  { to: '/calendar', key: 'nav.calendar', icon: Calendar, end: false },
  { to: '/courses', key: 'nav.courses', icon: BookOpen, end: false },
  { to: '/profile', key: 'nav.profile', icon: UserRound, end: false },
] as const;

const DESKTOP_NAV_ITEMS = [
  { to: '/', key: 'nav.today', icon: CheckSquare, end: true },
  { to: '/agenda', key: 'nav.agenda', icon: ListTodo, end: false },
  { to: '/completed', key: 'nav.completed', icon: CheckCircle2, end: false },
  { to: '/calendar', key: 'nav.calendar', icon: Calendar, end: false },
  { to: '/courses', key: 'nav.courses', icon: BookOpen, end: false },
  { to: '/profile', key: 'nav.profile', icon: UserRound, end: false },
] as const;

export function AppShell() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const timezone = user?.timezone || DEFAULT_TIMEZONE;
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleCreateActivity = async (values: ActivityFormValues) => {
    setCreateError(null);
    setIsCreating(true);
    try {
      const { data, error } = await apiClient.POST('/activities', {
        body: buildActivityPayload(values, timezone),
      });
      if (error || !data) {
        setCreateError(parseApiError(error, t('errors.generic')));
        return;
      }
      setCreateOpen(false);
      navigate(`/activities/${data.id}`);
    } catch {
      setCreateError(t('errors.network'));
    } finally {
      setIsCreating(false);
    }
  };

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
            <div className="text-xs text-text-muted font-mono">{timezone}</div>
          </div>
        </div>

        <nav aria-label="Navegación principal" className="flex flex-col gap-1">
          {DESKTOP_NAV_ITEMS.map(({ to, key, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-text font-semibold'
                    : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t(key)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2">
          {user && (
            <div className="rounded-xl bg-surface-subtle p-3">
              <div className="text-xs font-semibold text-text-primary truncate">{user.name}</div>
              <div className="text-[11px] text-text-muted truncate">{user.email}</div>
            </div>
          )}
          <div className="rounded-xl bg-surface-subtle p-3 text-xs text-text-muted">
            {t('app.timezoneLabel', { timezone })}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('auth.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="bg-surface-card border-b border-border-subtle px-4 lg:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="lg:hidden font-bold text-lg text-brand-text">{t('app.name')}</div>
          <div className="hidden lg:block text-xs text-text-muted">{t('app.tagline')}</div>
          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('auth.logout')}
              className="lg:hidden inline-flex items-center justify-center rounded-xl border border-border-subtle p-2 text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('nav.newActivity')}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Bottom Nav Móvil */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-surface-card border-t border-border-subtle grid grid-cols-5 py-1.5"
      >
        {MOBILE_NAV_ITEMS.map(({ to, key, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                isActive ? 'text-brand-text' : 'text-text-muted'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{t(key)}</span>
          </NavLink>
        ))}
      </nav>

      <ActivityFormModal
        open={createOpen}
        activity={null}
        timeZone={timezone}
        submitError={createError}
        isSubmitting={isCreating}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateActivity}
      />
    </div>
  );
}
