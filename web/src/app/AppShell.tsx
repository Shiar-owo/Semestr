import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  BookOpen,
  ListTodo,
  LogOut,
  Plus,
  UserRound,
  WifiOff,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ActivityFormModal,
  type ActivityFormSubmitMeta,
} from '@/features/activities/ActivityFormModal';
import type { ActivityFormValues } from '@/features/activities/activitySchema';
import {
  buildActivityPayload,
  buildQuickCapturePayload,
} from '@/features/activities/dateTimeInput';
import { useAuth } from '@/features/auth/AuthContext';
import { CourseFormModal } from '@/features/courses/CourseFormModal';
import type { CourseFormValues } from '@/features/courses/courseSchema';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { useLastSyncedAt } from '@/features/offline/PersistedQueryProvider';
import { ThemeToggleButton } from '@/features/theme/ThemeToggleButton';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import { DEFAULT_TIMEZONE, formatUtcInTimeZone, resolveDateFormat } from '@/lib/date/utc';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';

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
  const { isOnline } = useOnlineStatus();
  const lastSyncedAt = useLastSyncedAt();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const timezone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);
  const formattedLastSynced = lastSyncedAt
    ? formatUtcInTimeZone(new Date(lastSyncedAt).toISOString(), timezone, dateFormat)
    : null;
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [recentCreated, setRecentCreated] = useState<ActivityDto | null>(null);

  const [createCourseOpen, setCreateCourseOpen] = useState(false);
  const [createCourseError, setCreateCourseError] = useState<string | null>(null);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);
  const [recentCreatedCourse, setRecentCreatedCourse] = useState<CourseDto | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !isOnline ||
        createOpen ||
        createCourseOpen ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }
      if (event.key.toLowerCase() !== 'n') {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setCreateError(null);
      setCreateOpen(true);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createCourseOpen, createOpen, isOnline]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleCreateActivity = async (
    values: ActivityFormValues,
    meta?: ActivityFormSubmitMeta,
  ) => {
    if (!isOnline) {
      setCreateError(t('offline.mutationBlocked'));
      return;
    }
    setCreateError(null);
    setIsCreating(true);
    try {
      const body = meta?.quickMode
        ? buildQuickCapturePayload(
            values.title,
            values.dueDateLocal,
            timezone,
            values.allDay,
            values.dueDateOnly,
            values.courseId,
            values.description,
          )
        : buildActivityPayload(values, timezone);
      const { data, error } = await apiClient.POST('/activities', { body });
      if (error || !data) {
        setCreateError(parseApiError(error, t('errors.generic')));
        return;
      }
      setCreateOpen(false);
      trackEvent('activity_created', {
        mode: meta?.quickMode ? 'quick' : 'full',
        allDay: values.allDay,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
      window.dispatchEvent(new CustomEvent('semestr:activity-created', { detail: data }));
      if (meta?.quickMode) {
        setRecentCreatedCourse(null);
        setRecentCreated(data);
      } else {
        setRecentCreated(null);
        navigate(`/activities/${data.id}`);
      }
    } catch {
      setCreateError(t('errors.network'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateCourse = async (values: CourseFormValues) => {
    if (!isOnline) {
      setCreateCourseError(t('offline.mutationBlocked'));
      return;
    }
    setCreateCourseError(null);
    setIsCreatingCourse(true);
    const toOptional = (value: string): string | null => {
      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : null;
    };
    try {
      const { data, error } = await apiClient.POST('/courses', {
        body: {
          name: values.name.trim(),
          code: toOptional(values.code),
          professor: toOptional(values.professor),
          period: toOptional(values.period),
          description: toOptional(values.description),
          color: values.color.trim().toUpperCase(),
        },
      });
      if (error || !data) {
        setCreateCourseError(parseApiError(error, t('errors.generic')));
        return;
      }
      setCreateCourseOpen(false);
      trackEvent('course_created');
      queryClient.setQueryData(queryKeys.courseDetail(data.id), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.coursesAll });
      setRecentCreated(null);
      setRecentCreatedCourse(data);
    } catch {
      setCreateCourseError(t('errors.network'));
    } finally {
      setIsCreatingCourse(false);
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
          <div className="rounded-xl bg-surface-subtle p-3 text-xs text-text-muted space-y-1">
            <div>{t('app.timezoneLabel', { timezone })}</div>
            {isOnline && formattedLastSynced && (
              <div
                data-testid="sidebar-last-synced"
                className="text-[11px] text-text-muted/90 truncate"
              >
                {t('offline.lastUpdated', { date: formattedLastSynced })}
              </div>
            )}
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
              disabled={!isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              onClick={() => {
                if (!isOnline) return;
                setCreateCourseError(null);
                setCreateCourseOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('nav.newCourse')}</span>
            </button>
            <button
              type="button"
              disabled={!isOnline}
              title={
                isOnline
                  ? t('pages.activities.quickCapture.shortcutHint')
                  : t('offline.readOnlyActionHint')
              }
              onClick={() => {
                if (!isOnline) return;
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('nav.newActivity')}</span>
            </button>
          </div>
        </header>

        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            data-testid="offline-readonly-banner"
            className="bg-amber-500/15 border-b border-amber-500/40 px-4 lg:px-6 py-2.5 text-amber-900 dark:text-amber-200"
          >
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <WifiOff className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                <div className="min-w-0">
                  <span className="font-bold">{t('offline.bannerTitle')}</span>
                  <span className="text-amber-900/85 dark:text-amber-200/85">
                    {' '}
                    — {t('offline.bannerDescription')}
                  </span>
                </div>
              </div>
              <span
                data-testid="offline-last-synced"
                className="shrink-0 rounded-full bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-xs font-semibold tabular-nums"
              >
                {formattedLastSynced
                  ? t('offline.lastUpdated', { date: formattedLastSynced })
                  : t('offline.neverSynced')}
              </span>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto space-y-4">
          {recentCreated && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {t('pages.activities.quickCapture.createdToast', { title: recentCreated.title })}
                </span>
              </span>
              <div className="flex items-center gap-3">
                <Link
                  to={`/activities/${recentCreated.id}`}
                  onClick={() => setRecentCreated(null)}
                  className="font-semibold underline hover:opacity-80"
                >
                  {t('pages.activities.quickCapture.viewDetail')}
                </Link>
                <button
                  type="button"
                  onClick={() => setRecentCreated(null)}
                  className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>
          )}
          {recentCreatedCourse && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {t('pages.courses.createdToast', { name: recentCreatedCourse.name })}
                </span>
              </span>
              <div className="flex items-center gap-3">
                <Link
                  to="/courses"
                  onClick={() => setRecentCreatedCourse(null)}
                  className="font-semibold underline hover:opacity-80"
                >
                  {t('pages.courses.viewCourses')}
                </Link>
                <button
                  type="button"
                  onClick={() => setRecentCreatedCourse(null)}
                  className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>
          )}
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
        initialMode="quick"
        timeZone={timezone}
        dateFormat={dateFormat}
        submitError={createError}
        isSubmitting={isCreating}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateActivity}
      />

      <CourseFormModal
        open={createCourseOpen}
        course={null}
        submitError={createCourseError}
        isSubmitting={isCreatingCourse}
        onClose={() => setCreateCourseOpen(false)}
        onSubmit={handleCreateCourse}
      />
    </div>
  );
}
