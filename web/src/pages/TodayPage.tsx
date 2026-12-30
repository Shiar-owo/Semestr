import { useMemo, useState, type CSSProperties } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  ListTodo,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ActivityFormModal,
  type ActivityFormSubmitMeta,
} from '@/features/activities/ActivityFormModal';
import type { ActivityFormValues } from '@/features/activities/activitySchema';
import { QuickCaptureBar } from '@/features/activities/QuickCaptureBar';
import {
  buildActivityPayload,
  buildQuickCapturePayload,
  dateInputToUtcIso,
  formatActivitySchedule,
} from '@/features/activities/dateTimeInput';
import { CollapsibleCourseGroup } from '@/features/agenda/CollapsibleCourseGroup';
import { groupPendingByCourse } from '@/features/agenda/groupActivities';
import { useCollapsibleGroups } from '@/features/agenda/useCollapsibleGroups';
import { useAuth } from '@/features/auth/AuthContext';
import { addDaysToDateKey, NEUTRAL_ACTIVITY_COLOR } from '@/features/calendar/calendarEvents';
import { OfflineUncachedCard } from '@/features/offline/OfflineUncachedCard';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import {
  DEFAULT_TIMEZONE,
  formatDateOnlyInTimeZone,
  getLocalDateKey,
  resolveDateFormat,
} from '@/lib/date/utc';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';
import { useTodayActivitiesQuery } from '@/lib/queries/useTodayActivitiesQuery';
import { useUpcomingActivitiesQuery } from '@/lib/queries/useUpcomingActivitiesQuery';

const TODAY_PAGE_SIZE = 6;

function buildCourseCardStyle(
  course: CourseDto | undefined,
  variant: 'overdue' | 'today' | 'upcoming',
): CSSProperties | undefined {
  if (variant === 'today') {
    if (!course) {
      return undefined;
    }
    return {
      borderLeftColor: course.color,
      borderColor: `color-mix(in srgb, ${course.color} 34%, var(--color-border-subtle))`,
      backgroundColor: `color-mix(in srgb, ${course.color} 10%, var(--color-surface-card))`,
    };
  }
  if (variant === 'overdue') {
    if (!course) {
      return undefined;
    }
    return {
      backgroundColor: `color-mix(in srgb, ${course.color} 8%, var(--color-surface-card))`,
    };
  }
  return {
    borderLeftColor: course?.color ?? NEUTRAL_ACTIVITY_COLOR,
    ...(course
      ? { backgroundColor: `color-mix(in srgb, ${course.color} 6%, var(--color-surface-card))` }
      : {}),
  };
}

export function TodayPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();

  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);

  const todayQuery = useTodayActivitiesQuery({ includeArchivedCourses: false });
  const coursesQuery = useCoursesQuery({ archived: false });

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastCompleted, setLastCompleted] = useState<ActivityDto | null>(null);
  const [todayGroupMode, setTodayGroupMode] = useState<'time' | 'course'>('time');
  const [todayPage, setTodayPage] = useState(0);
  const todayCourseCollapse = useCollapsibleGroups();

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const courseMap = useMemo(() => {
    const map = new Map<string, CourseDto>();
    for (const course of coursesQuery.data ?? []) {
      map.set(course.id, course);
    }
    return map;
  }, [coursesQuery.data]);

  const data = todayQuery.data;
  const overdue = useMemo(() => data?.overdue ?? [], [data?.overdue]);
  const today = useMemo(() => data?.today ?? [], [data?.today]);
  const summary = data?.summary;
  const localTodayKey = data?.date || getLocalDateKey(new Date().toISOString(), timeZone);
  const formattedTodayLabel = formatDateOnlyInTimeZone(
    `${localTodayKey}T12:00:00Z`,
    'UTC',
    dateFormat,
  );
  const hasOverdue = overdue.length > 0;
  const hasToday = today.length > 0;
  const todayTotalPages = Math.max(1, Math.ceil(today.length / TODAY_PAGE_SIZE));
  const safeTodayPage = Math.min(todayPage, todayTotalPages - 1);
  const paginatedToday = useMemo(
    () =>
      today.slice(
        safeTodayPage * TODAY_PAGE_SIZE,
        (safeTodayPage + 1) * TODAY_PAGE_SIZE,
      ),
    [safeTodayPage, today],
  );
  const todayCourseGroups = useMemo(
    () =>
      todayGroupMode === 'course'
        ? groupPendingByCourse(today, courseMap, t('pages.today.noCourse'))
        : [],
    [courseMap, t, today, todayGroupMode],
  );

  const tomorrowStartUtc = useMemo(() => {
    const tomorrowKey = addDaysToDateKey(localTodayKey, 1);
    return dateInputToUtcIso(tomorrowKey, timeZone);
  }, [localTodayKey, timeZone]);

  const shouldLoadUpcoming =
    Boolean(data) &&
    (summary ? summary.pendingCount > overdue.length + today.length : true);

  const upcomingQuery = useUpcomingActivitiesQuery({
    from: tomorrowStartUtc,
    limit: 3,
    includeArchivedCourses: false,
    enabled: shouldLoadUpcoming,
  });

  const upcoming = useMemo(() => {
    if (!shouldLoadUpcoming) {
      return [];
    }
    const existingIds = new Set([...overdue, ...today].map((item) => item.id));
    return (upcomingQuery.data?.content ?? []).filter((item) => !existingIds.has(item.id));
  }, [overdue, shouldLoadUpcoming, today, upcomingQuery.data?.content]);

  const getUpcomingRelativeBadge = (dueDateIso: string): string | undefined => {
    const dueKey = getLocalDateKey(dueDateIso, timeZone);
    const [ty, tm, td] = localTodayKey.split('-').map((n) => Number.parseInt(n, 10));
    const [dy, dm, dd] = dueKey.split('-').map((n) => Number.parseInt(n, 10));
    const diffDays = Math.round(
      (Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / (24 * 60 * 60 * 1000),
    );
    if (diffDays === 1) {
      return t('pages.today.upcomingTomorrowBadge');
    }
    if (diffDays > 1) {
      return t('pages.today.upcomingInDaysBadge', { count: diffDays });
    }
    return undefined;
  };

  const invalidateActivities = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
  };

  const handleComplete = async (item: ActivityDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setActionError(null);
    setTogglingId(item.id);
    try {
      const result = await apiClient.POST('/activities/{id}/complete', {
        params: { path: { id: item.id } },
      });
      if (result.error || !result.data) {
        setActionError(parseApiError(result.error, t('errors.generic')));
        return;
      }
      setLastCompleted(result.data);
      trackEvent('activity_completed');
      await invalidateActivities();
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleUndoComplete = async (item: ActivityDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setActionError(null);
    setTogglingId(item.id);
    try {
      const result = await apiClient.POST('/activities/{id}/reopen', {
        params: { path: { id: item.id } },
      });
      if (result.error || !result.data) {
        setActionError(parseApiError(result.error, t('errors.generic')));
        return;
      }
      setLastCompleted(null);
      await invalidateActivities();
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setTogglingId(null);
    }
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
            timeZone,
            values.allDay,
            values.dueDateOnly,
            values.courseId,
            values.description,
          )
        : buildActivityPayload(values, timeZone);
      const { data: created, error } = await apiClient.POST('/activities', { body });
      if (error || !created) {
        setCreateError(parseApiError(error, t('errors.generic')));
        return;
      }
      setCreateOpen(false);
      trackEvent('activity_created', {
        mode: meta?.quickMode ? 'quick' : 'full',
        allDay: values.allDay,
      });
      await invalidateActivities();
    } catch {
      setCreateError(t('errors.network'));
    } finally {
      setIsCreating(false);
    }
  };

  const renderActivityCard = (
    item: ActivityDto,
    variant: 'overdue' | 'today' | 'upcoming',
    upcomingLabel?: string,
  ) => {
    const course = item.courseId ? courseMap.get(item.courseId) : undefined;
    const isToggling = togglingId === item.id;
    const isOverdue = variant === 'overdue';
    const isTodayCard = variant === 'today';

    const cardSurfaceClass = isOverdue
      ? 'border-status-overdue-border border-l-4 border-l-status-overdue bg-surface-card'
      : isTodayCard
        ? 'border-brand-500/40 dark:border-brand-400/40 border-l-4 border-l-brand-600 dark:border-l-brand-400 bg-surface-card shadow-xs'
        : 'border-border-subtle bg-surface-card/75 hover:bg-surface-card';

    return (
      <li
        key={item.id}
        data-course-color={course?.color ?? undefined}
        style={buildCourseCardStyle(course, variant)}
        className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors ${cardSurfaceClass}`}
      >
        <Link
          to={`/activities/${item.id}`}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
        >
          <div className="min-w-0 space-y-1">
            <div className="font-semibold text-sm truncate">{item.title}</div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {formatActivitySchedule(
                    item,
                    timeZone,
                    t('pages.activities.allDayBadge'),
                    dateFormat,
                  )}
                </span>
              </span>
              {isTodayCard && (
                <span className="rounded-full bg-brand-600 dark:bg-brand-500 text-white px-2 py-0.5 font-semibold">
                  {t('pages.today.todayBadge')}
                </span>
              )}
              {upcomingLabel && (
                <span className="rounded-full bg-surface-subtle border border-border-subtle text-text-secondary px-2 py-0.5 font-medium">
                  {upcomingLabel}
                </span>
              )}
              {course && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 font-medium text-text-secondary">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: course.color }}
                  />
                  <span className="truncate max-w-36">{course.name}</span>
                </span>
              )}
              {isOverdue && (
                <span className="rounded-full bg-status-overdue-bg border border-status-overdue-border text-status-overdue px-2 py-0.5 font-semibold">
                  {t('pages.activities.overdueBadge')}
                </span>
              )}
              {item.allDay && (
                <span className="rounded-full bg-brand-50 text-brand-text px-2 py-0.5 font-medium">
                  {t('pages.activities.allDayBadge')}
                </span>
              )}
              <span className="rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 font-medium">
                {t(`activityType.${item.type}`)}
              </span>
              <span className="rounded-full bg-surface-subtle px-2 py-0.5 font-medium">
                {t(`priority.${item.priority}`)}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-text-muted shrink-0 hidden sm:block" />
        </Link>

        <button
          type="button"
          disabled={isToggling || !isOnline}
          aria-label={t('pages.activities.completeAria', { title: item.title })}
          title={isOnline ? t('pages.activities.completeAction') : t('offline.readOnlyActionHint')}
          onClick={() => void handleComplete(item)}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('pages.activities.completeAction')}</span>
        </button>
      </li>
    );
  };

  const renderCompactUpcomingRow = (item: ActivityDto, upcomingLabel?: string) => {
    const course = item.courseId ? courseMap.get(item.courseId) : undefined;
    const isToggling = togglingId === item.id;

    return (
      <li
        key={item.id}
        data-course-color={course?.color ?? undefined}
        style={buildCourseCardStyle(course, 'upcoming')}
        className="flex items-center justify-between gap-2.5 rounded-xl border border-l-[3px] border-border-subtle bg-surface-card/70 hover:bg-surface-card px-3.5 py-2.5 transition-colors"
      >
        <Link
          to={`/activities/${item.id}`}
          className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 hover:opacity-85 transition-opacity"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: course?.color ?? '#64748B' }}
            aria-hidden="true"
          />
          <span className="text-sm font-medium truncate max-w-full">{item.title}</span>
          {course && (
            <span className="text-xs text-text-muted hidden sm:inline truncate max-w-32">
              {course.name}
            </span>
          )}
          <span className="text-xs text-text-muted inline-flex items-center gap-1 ml-auto sm:ml-0">
            <CalendarClock className="w-3 h-3 shrink-0" />
            <span>
              {formatActivitySchedule(
                item,
                timeZone,
                t('pages.activities.allDayBadge'),
                dateFormat,
              )}
            </span>
          </span>
          {upcomingLabel && (
            <span className="rounded-full bg-surface-subtle border border-border-subtle text-text-secondary px-2 py-0.5 text-[11px] font-medium">
              {upcomingLabel}
            </span>
          )}
        </Link>

        <button
          type="button"
          disabled={isToggling || !isOnline}
          aria-label={t('pages.activities.completeAria', { title: item.title })}
          title={isOnline ? t('pages.activities.completeAction') : t('offline.readOnlyActionHint')}
          onClick={() => void handleComplete(item)}
          className="shrink-0 inline-flex items-center justify-center rounded-lg border border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 p-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
      </li>
    );
  };

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pages.today.title')}</h1>
          <p className="text-sm text-text-secondary mt-1">
            {formattedTodayLabel} · {t('pages.today.subtitle')}
          </p>
        </div>
      </header>

      {/* Tarjetas de resumen semanal (VIS-08) */}
      <div
        aria-label={t('pages.today.title')}
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <Link
          to="/agenda?overdue=true"
          className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-4 transition-opacity hover:opacity-90"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-status-overdue">
            <span>{t('pages.today.summary.overdue')}</span>
            <AlertTriangle className="w-4 h-4 shrink-0" />
          </div>
          <div
            data-testid="summary-overdue-count"
            className="text-2xl font-bold tracking-tight text-status-overdue mt-1.5 tabular-nums"
          >
            {summary?.overdueCount ?? '—'}
          </div>
        </Link>

        <div className="rounded-2xl bg-status-pending-bg border border-status-pending-border p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-status-pending">
            <span>{t('pages.today.summary.today')}</span>
            <CalendarCheck2 className="w-4 h-4 shrink-0" />
          </div>
          <div
            data-testid="summary-today-count"
            className="text-2xl font-bold tracking-tight text-status-pending mt-1.5 tabular-nums"
          >
            {summary?.todayCount ?? '—'}
          </div>
        </div>

        <Link
          to="/agenda"
          className="rounded-2xl bg-surface-card border border-border-subtle p-4 transition-colors hover:bg-surface-subtle"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-text-secondary">
            <span>{t('pages.today.summary.pending')}</span>
            <ListTodo className="w-4 h-4 shrink-0" />
          </div>
          <div
            data-testid="summary-pending-count"
            className="text-2xl font-bold tracking-tight text-text-primary mt-1.5 tabular-nums"
          >
            {summary?.pendingCount ?? '—'}
          </div>
        </Link>

        <Link
          to="/agenda?tab=completed"
          className="rounded-2xl bg-status-done-bg border border-status-done-border p-4 transition-opacity hover:opacity-90"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-status-done">
            <span>{t('pages.today.summary.completedThisWeek')}</span>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          </div>
          <div
            data-testid="summary-completed-week-count"
            className="text-2xl font-bold tracking-tight text-status-done mt-1.5 tabular-nums"
          >
            {summary?.completedThisWeekCount ?? '—'}
          </div>
        </Link>
      </div>

      {/* Captura rápida inline (ACT-10) */}
      <QuickCaptureBar />

      {lastCompleted && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-status-done-bg border border-status-done-border px-4 py-2.5 text-sm text-status-done"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t('pages.today.completedFeedback', { title: lastCompleted.title })}</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={togglingId === lastCompleted.id || !isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              onClick={() => void handleUndoComplete(lastCompleted)}
              className="inline-flex items-center gap-1 text-xs font-semibold underline hover:opacity-80 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('pages.today.undoComplete')}</span>
            </button>
            <button
              type="button"
              onClick={() => setLastCompleted(null)}
              className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-4 py-2.5 text-sm text-status-overdue"
        >
          {actionError}
        </div>
      )}

      {!isOnline && !todayQuery.data && todayQuery.isPending && <OfflineUncachedCard />}

      {(isOnline || Boolean(todayQuery.data)) && todayQuery.isLoading && (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
          {t('pages.today.loading')}
        </div>
      )}

      {(isOnline || Boolean(todayQuery.data)) && !todayQuery.isLoading && todayQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 text-sm text-status-overdue"
        >
          <span>{t('pages.today.loadError')}</span>
          <button
            type="button"
            onClick={() => void todayQuery.refetch()}
            className="rounded-lg border border-status-overdue-border px-3 py-1.5 text-xs font-semibold hover:opacity-80 cursor-pointer"
          >
            {t('pages.today.retry')}
          </button>
        </div>
      )}

      {(isOnline || Boolean(todayQuery.data)) && !todayQuery.isLoading && !todayQuery.isError && !hasOverdue && !hasToday && (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-8 text-center space-y-3">
          <p className="text-sm text-text-secondary">{t('pages.today.empty')}</p>
          <button
            type="button"
            disabled={!isOnline}
            title={isOnline ? undefined : t('offline.readOnlyActionHint')}
            onClick={() => {
              if (!isOnline) return;
              setCreateError(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('pages.today.emptyCta')}</span>
          </button>
        </div>
      )}

      {Boolean(todayQuery.data) && !todayQuery.isLoading && !todayQuery.isError && (hasOverdue || hasToday) && (
        <div className="space-y-6">
          {hasOverdue && (
            <section aria-label={t('pages.today.overdueSection')} className="space-y-2.5">
              <h2 className="text-sm font-bold text-status-overdue flex items-center gap-2">
                <span>{t('pages.today.overdueSection')}</span>
                <span className="rounded-full bg-status-overdue-bg border border-status-overdue-border px-2 py-0.5 text-xs tabular-nums">
                  {overdue.length}
                </span>
              </h2>
              <ul className="space-y-2.5">
                {overdue.map((item) => renderActivityCard(item, 'overdue'))}
              </ul>
            </section>
          )}

          <section
            aria-label={t('pages.today.todaySection')}
            data-highlighted={hasToday ? 'true' : undefined}
            className={
              hasToday
                ? 'rounded-2xl bg-brand-50/60 dark:bg-brand-50/35 border border-brand-500/30 dark:border-brand-400/35 p-4 sm:p-5 space-y-3 shadow-xs'
                : 'space-y-2.5'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-brand-text flex items-center gap-2">
                {hasToday && (
                  <CalendarCheck2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                )}
                <span>{t('pages.today.todaySection')}</span>
                <span
                  className={
                    hasToday
                      ? 'rounded-full bg-brand-600 dark:bg-brand-500 text-white px-2 py-0.5 text-xs tabular-nums'
                      : 'rounded-full bg-brand-50 px-2 py-0.5 text-xs tabular-nums'
                  }
                >
                  {today.length}
                </span>
              </h2>

              {hasToday && (
                <div
                  role="group"
                  aria-label={t('pages.today.groupByLabel')}
                  className="inline-flex items-center gap-1 rounded-xl bg-surface-card/80 p-1 border border-border-subtle"
                >
                  <button
                    type="button"
                    aria-pressed={todayGroupMode === 'time'}
                    onClick={() => setTodayGroupMode('time')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      todayGroupMode === 'time'
                        ? 'bg-brand-600 dark:bg-brand-500 text-white shadow-xs'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {t('pages.today.groupByTime')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={todayGroupMode === 'course'}
                    onClick={() => setTodayGroupMode('course')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      todayGroupMode === 'course'
                        ? 'bg-violet-600 dark:bg-violet-500 text-white shadow-xs'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {t('pages.today.groupByCourse')}
                  </button>
                </div>
              )}
            </div>
            {hasToday ? (
              todayGroupMode === 'course' ? (
                <div className="space-y-3">
                  {todayCourseGroups.length > 1 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const keys = todayCourseGroups.map((group) => group.key);
                          if (todayCourseCollapse.areAllCollapsed(keys)) {
                            todayCourseCollapse.expandAll();
                          } else {
                            todayCourseCollapse.collapseAll(keys);
                          }
                        }}
                        className="rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
                      >
                        {todayCourseCollapse.areAllCollapsed(
                          todayCourseGroups.map((group) => group.key),
                        )
                          ? t('courseGroups.expandAll')
                          : t('courseGroups.collapseAll')}
                      </button>
                    </div>
                  )}
                  <div className="space-y-3">
                    {todayCourseGroups.map((group) => (
                      <CollapsibleCourseGroup
                        key={group.key}
                        headingLevel="h3"
                        courseName={group.courseName}
                        courseColor={group.courseColor}
                        count={group.items.length}
                        expanded={todayCourseCollapse.isExpanded(group.key)}
                        onToggle={() => todayCourseCollapse.toggleGroup(group.key)}
                      >
                        <ul className="course-tree-list">
                          {group.items.map((item) => renderActivityCard(item, 'today'))}
                        </ul>
                      </CollapsibleCourseGroup>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <ul className="space-y-2.5">
                    {paginatedToday.map((item) => renderActivityCard(item, 'today'))}
                  </ul>
                  {todayTotalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-brand-500/20">
                      <span className="text-xs text-text-muted tabular-nums">
                        {t('pages.today.pagination', {
                          page: safeTodayPage + 1,
                          total: todayTotalPages,
                          count: today.length,
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safeTodayPage <= 0}
                          onClick={() => setTodayPage((prev) => Math.max(0, prev - 1))}
                          className="rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {t('pages.today.prevPage')}
                        </button>
                        <button
                          type="button"
                          disabled={safeTodayPage + 1 >= todayTotalPages}
                          onClick={() =>
                            setTodayPage((prev) => Math.min(todayTotalPages - 1, prev + 1))
                          }
                          className="rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {t('pages.today.nextPage')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="rounded-2xl bg-surface-card border border-border-subtle p-5 text-sm text-text-muted">
                {t('pages.today.todayEmptyWithOverdue')}
              </div>
            )}
          </section>
        </div>
      )}

      {Boolean(todayQuery.data) && !todayQuery.isLoading && !todayQuery.isError && upcoming.length > 0 && (
        <section
          aria-label={t('pages.today.upcomingSectionTitle')}
          className="space-y-3 pt-3 border-t border-dashed border-border-subtle"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-text-secondary flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-text-muted shrink-0" />
                <span>{t('pages.today.upcomingSectionTitle')}</span>
                <span className="rounded-full bg-surface-subtle border border-border-subtle text-text-secondary px-2 py-0.5 text-xs tabular-nums">
                  {upcoming.length}
                </span>
              </h2>
              <p className="text-xs text-text-muted">
                {hasToday
                  ? t('pages.today.upcomingSectionSubtitleWithToday')
                  : t('pages.today.upcomingSectionSubtitle')}
              </p>
            </div>
            <Link
              to="/agenda"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-500/35 bg-brand-50 hover:bg-brand-600 hover:text-white hover:border-brand-600 dark:border-brand-400/40 dark:bg-brand-500/15 dark:hover:bg-brand-500 dark:hover:text-white px-3 py-1.5 text-xs font-semibold text-brand-text transition-colors"
            >
              <span>{t('pages.today.upcomingViewAll')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ul className="space-y-2">
            {upcoming.map((item) =>
              renderCompactUpcomingRow(item, getUpcomingRelativeBadge(item.dueDate)),
            )}
          </ul>
        </section>
      )}

      <ActivityFormModal
        open={createOpen}
        activity={null}
        initialMode="quick"
        defaultDateKey={localTodayKey}
        timeZone={timeZone}
        dateFormat={dateFormat}
        submitError={createError}
        isSubmitting={isCreating}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateActivity}
      />
    </section>
  );
}
