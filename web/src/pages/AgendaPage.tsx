import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ActivityFormModal,
  type ActivityFormSubmitMeta,
} from '@/features/activities/ActivityFormModal';
import type { ActivityFormValues } from '@/features/activities/activitySchema';
import {
  buildActivityPayload,
  buildQuickCapturePayload,
  formatActivitySchedule,
} from '@/features/activities/dateTimeInput';
import { CollapsibleCourseGroup } from '@/features/agenda/CollapsibleCourseGroup';
import { groupAgendaActivities, groupPendingByCourse } from '@/features/agenda/groupActivities';
import { useAgendaFilters } from '@/features/agenda/useAgendaFilters';
import { useCollapsibleGroups } from '@/features/agenda/useCollapsibleGroups';
import { useAuth } from '@/features/auth/AuthContext';
import { CompletedActivitiesTab } from '@/features/completed/CompletedActivitiesTab';
import { OfflineUncachedCard } from '@/features/offline/OfflineUncachedCard';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto, CourseDto, PagedActivitiesDto } from '@/lib/api/schema';
import type { ActivityPriority, ActivityType } from '@/lib/api/types';
import {
  DEFAULT_TIMEZONE,
  isActivityOverdue,
  resolveDateFormat,
} from '@/lib/date/utc';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useAgendaActivitiesQuery } from '@/lib/queries/useAgendaActivitiesQuery';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';

const ACTIVITY_TYPES: ActivityType[] = ['TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO'];
const ACTIVITY_PRIORITIES: ActivityPriority[] = ['ALTA', 'MEDIA', 'BAJA'];

type AgendaTab = 'pending' | 'completed';
type PendingGroupMode = 'date' | 'course';

export function AgendaPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters, setFilter, setFilters, resetFilters, activeFilterCount, toQueryParams } =
    useAgendaFilters();
  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);

  const activeTab: AgendaTab =
    searchParams.get('tab') === 'completed' || filters.status === 'COMPLETADA'
      ? 'completed'
      : 'pending';

  const [groupMode, setGroupMode] = useState<PendingGroupMode>('date');
  const [searchInput, setSearchInput] = useState(filters.q ?? '');
  const agendaCourseCollapse = useCollapsibleGroups();

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastCompleted, setLastCompleted] = useState<ActivityDto | null>(null);

  const agendaQueryParams = useMemo(() => {
    const apiQuery = toQueryParams();
    return {
      ...apiQuery,
      status: 'PENDIENTE' as const,
      page: filters.page ?? 0,
      size: filters.size ?? 50,
      ...(filters.courseId ? {} : { include_archived_courses: false }),
    };
  }, [filters.courseId, filters.page, filters.size, toQueryParams]);

  const coursesQuery = useCoursesQuery({ archived: false });
  const activitiesQuery = useAgendaActivitiesQuery({
    query: agendaQueryParams,
    enabled: activeTab === 'pending',
  });

  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const activities = useMemo(
    () => activitiesQuery.data?.content ?? [],
    [activitiesQuery.data?.content],
  );
  const totalPages = activitiesQuery.data?.totalPages ?? 0;
  const showUncachedOffline =
    activeTab === 'pending' &&
    !isOnline &&
    !activitiesQuery.data &&
    activitiesQuery.isPending;
  const loading = activeTab === 'pending' && !showUncachedOffline && activitiesQuery.isLoading;
  const loadError =
    activeTab === 'pending' && !showUncachedOffline && activitiesQuery.isError
      ? activitiesQuery.error.message || t('pages.agenda.loadError')
      : null;

  const courseMap = useMemo(() => {
    const map = new Map<string, CourseDto>();
    for (const course of courses) {
      map.set(course.id, course);
    }
    return map;
  }, [courses]);

  // Mantener input sincronizado cuando se limpian filtros o cambia la URL
  useEffect(() => {
    setSearchInput(filters.q ?? '');
  }, [filters.q]);

  // Debounce de búsqueda q hacia la capa encapsulada de filtros (§8)
  useEffect(() => {
    if (activeTab !== 'pending') {
      return;
    }
    const current = filters.q ?? '';
    if (searchInput === current) {
      return;
    }
    const timer = window.setTimeout(() => {
      setFilters({ q: searchInput.trim() || undefined, page: undefined });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [activeTab, filters.q, searchInput, setFilters]);

  const groupedByDate = useMemo(
    () => groupAgendaActivities(activities, timeZone),
    [activities, timeZone],
  );

  const groupedByCourse = useMemo(
    () =>
      groupMode === 'course'
        ? groupPendingByCourse(activities, courseMap, t('pages.agenda.noCourse'))
        : [],
    [activities, courseMap, groupMode, t],
  );

  const handleTabChange = (nextTab: AgendaTab) => {
    if (nextTab === activeTab) {
      return;
    }
    setActionError(null);
    setLastCompleted(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextTab === 'completed') {
        next.set('tab', 'completed');
        next.delete('status');
        next.delete('overdue');
        next.delete('type');
        next.delete('priority');
        next.delete('page');
      } else {
        next.delete('tab');
        if (next.get('status') === 'COMPLETADA') {
          next.delete('status');
        }
      }
      return next;
    });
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
      if (!meta?.quickMode) {
        navigate(`/activities/${data.id}`);
      }
    } catch {
      setCreateError(t('errors.network'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleCompleteActivity = async (item: ActivityDto) => {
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
      const updatedActivity = result.data;
      setLastCompleted(updatedActivity);
      trackEvent('activity_completed');
      queryClient.setQueryData<PagedActivitiesDto>(
        queryKeys.activitiesAgenda(agendaQueryParams),
        (prev) =>
          prev
            ? {
                ...prev,
                content: prev.content.filter((current) => current.id !== updatedActivity.id),
                totalElements: Math.max(0, prev.totalElements - 1),
              }
            : prev,
      );
      queryClient.setQueryData(queryKeys.activityDetail(updatedActivity.id), updatedActivity);
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'activities' && query.queryKey[1] !== 'agenda',
      });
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
      await queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setTogglingId(null);
    }
  };

  const renderActivityCard = (item: ActivityDto) => {
    const isOverdue = item.overdue ?? isActivityOverdue(item, new Date(), timeZone);
    const isToggling = togglingId === item.id;
    const course = item.courseId ? courseMap.get(item.courseId) : undefined;

    return (
      <li
        key={item.id}
        className={`flex items-center justify-between gap-3 rounded-2xl bg-surface-card border p-4 transition-colors ${
          isOverdue ? 'border-status-overdue-border' : 'border-border-subtle'
        }`}
      >
        <Link
          to={`/activities/${item.id}`}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
        >
          <div className="min-w-0 space-y-1">
            <div className="font-semibold text-sm truncate">{item.title}</div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5" />
                <span>
                  {formatActivitySchedule(
                    item,
                    timeZone,
                    t('pages.activities.allDayBadge'),
                    dateFormat,
                  )}
                </span>
              </span>
              {course && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 font-medium text-text-secondary">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: course.color }}
                  />
                  <span>{course.name}</span>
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
          title={
            !isOnline ? t('offline.readOnlyActionHint') : t('pages.activities.completeAction')
          }
          onClick={() => void handleCompleteActivity(item)}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('pages.activities.completeAction')}</span>
        </button>
      </li>
    );
  };

  const currentPage = filters.page ?? 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pages.agenda.title')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('pages.agenda.subtitle')}</p>
        </div>

        {/* Tabs internos: Pendientes | Completadas */}
        <div
          role="tablist"
          aria-label={t('pages.agenda.tabsAria')}
          className="inline-flex rounded-xl bg-surface-subtle p-1 border border-border-subtle"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pending'}
            onClick={() => handleTabChange('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'pending'
                ? 'bg-brand-600 dark:bg-brand-500 text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-card/60'
            }`}
          >
            {t('pages.agenda.tabs.pending')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'completed'}
            onClick={() => handleTabChange('completed')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'completed'
                ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-xs'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-card/60'
            }`}
          >
            {t('pages.agenda.tabs.completed')}
          </button>
        </div>
      </div>

      {activeTab === 'completed' ? (
        <CompletedActivitiesTab />
      ) : (
        <>
          {/* Barra de filtros y agrupación encapsulada (§8) */}
          <div className="rounded-2xl bg-surface-card border border-border-subtle p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="search"
                aria-label={t('filters.searchPlaceholder')}
                placeholder={t('filters.searchPlaceholder')}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="flex-1 min-w-52 rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
              />

              <div
                role="group"
                aria-label={t('pages.agenda.groupByLabel')}
                className="inline-flex items-center gap-1 rounded-xl bg-surface-subtle p-1 border border-border-subtle"
              >
                <span className="px-2 text-xs font-semibold text-text-muted hidden sm:inline">
                  {t('pages.agenda.groupByLabel')}:
                </span>
                <button
                  type="button"
                  aria-pressed={groupMode === 'date'}
                  onClick={() => setGroupMode('date')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    groupMode === 'date'
                      ? 'bg-brand-600 dark:bg-brand-500 text-white shadow-xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {t('pages.agenda.groupByDate')}
                </button>
                <button
                  type="button"
                  aria-pressed={groupMode === 'course'}
                  onClick={() => setGroupMode('course')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    groupMode === 'course'
                      ? 'bg-violet-600 dark:bg-violet-500 text-white shadow-xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {t('pages.agenda.groupByCourse')}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label={t('filters.course')}
                value={filters.courseId ?? ''}
                onChange={(e) => {
                  setFilters({ courseId: e.target.value || undefined, page: undefined });
                }}
                className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
              >
                <option value="">{t('filters.allCourses')}</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('filters.type')}
                value={filters.type ?? ''}
                onChange={(e) => {
                  setFilters({ type: (e.target.value as ActivityType) || undefined, page: undefined });
                }}
                className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
              >
                <option value="">{t('filters.allTypes')}</option>
                {ACTIVITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`activityType.${type}`)}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('filters.priority')}
                value={filters.priority ?? ''}
                onChange={(e) => {
                  setFilters({
                    priority: (e.target.value as ActivityPriority) || undefined,
                    page: undefined,
                  });
                }}
                className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
              >
                <option value="">{t('filters.allPriorities')}</option>
                {ACTIVITY_PRIORITIES.map((prio) => (
                  <option key={prio} value={prio}>
                    {t(`priority.${prio}`)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-pressed={filters.overdue === true}
                onClick={() => {
                  setFilters({
                    overdue: filters.overdue === true ? undefined : true,
                    page: undefined,
                  });
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  filters.overdue === true
                    ? 'border-status-overdue-border bg-status-overdue-bg text-status-overdue'
                    : 'border-border-subtle bg-surface-subtle text-text-secondary hover:text-text-primary'
                }`}
              >
                {t('filters.overdueOnly')}
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    resetFilters();
                  }}
                  className="rounded-lg border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer ml-auto"
                >
                  {t('filters.clear')} ({t('filters.activeCount', { count: activeFilterCount })})
                </button>
              )}
            </div>
          </div>

          {lastCompleted && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-status-done-bg border border-status-done-border px-4 py-2.5 text-sm text-status-done"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t('pages.agenda.completedFeedback', { title: lastCompleted.title })}</span>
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
                  <span>{t('pages.agenda.undoComplete')}</span>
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

          {showUncachedOffline && <OfflineUncachedCard />}

          {loading && (
            <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
              {t('pages.agenda.loading')}
            </div>
          )}

          {!showUncachedOffline && !loading && loadError && (
            <div
              role="alert"
              className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 text-sm text-status-overdue"
            >
              {loadError}
            </div>
          )}

          {!showUncachedOffline && !loading && !loadError && activities.length === 0 && (
            <div className="rounded-2xl bg-surface-card border border-border-subtle p-8 text-center space-y-3">
              {activeFilterCount > 0 ? (
                <>
                  <h2 className="text-base font-bold">{t('pages.agenda.emptyFilteredTitle')}</h2>
                  <p className="text-sm text-text-secondary">
                    {t('pages.agenda.emptyFilteredSubtitle')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      resetFilters();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold hover:bg-surface-subtle cursor-pointer"
                  >
                    {t('filters.clear')}
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-base font-bold">{t('pages.agenda.emptyTitle')}</h2>
                  <p className="text-sm text-text-secondary">{t('pages.agenda.emptySubtitle')}</p>
                  <button
                    type="button"
                    disabled={!isOnline}
                    title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                    onClick={() => {
                      if (!isOnline) return;
                      setCreateError(null);
                      setCreateOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('pages.agenda.emptyCta')}</span>
                  </button>
                </>
              )}
            </div>
          )}

          {!showUncachedOffline && !loading && !loadError && activities.length > 0 && (
            <div className="space-y-6">
              {groupMode === 'date' ? (
                <>
                  {groupedByDate.overdue.length > 0 && (
                    <section aria-label={t('pages.agenda.groups.overdue')} className="space-y-2.5">
                      <h2 className="text-sm font-bold text-status-overdue flex items-center gap-2">
                        <span>{t('pages.agenda.groups.overdue')}</span>
                        <span className="rounded-full bg-status-overdue-bg border border-status-overdue-border px-2 py-0.5 text-xs">
                          {groupedByDate.overdue.length}
                        </span>
                      </h2>
                      <ul className="space-y-2.5">
                        {groupedByDate.overdue.map(renderActivityCard)}
                      </ul>
                    </section>
                  )}

                  {groupedByDate.today.length > 0 && (
                    <section aria-label={t('pages.agenda.groups.today')} className="space-y-2.5">
                      <h2 className="text-sm font-bold text-brand-text flex items-center gap-2">
                        <span>{t('pages.agenda.groups.today')}</span>
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs">
                          {groupedByDate.today.length}
                        </span>
                      </h2>
                      <ul className="space-y-2.5">
                        {groupedByDate.today.map(renderActivityCard)}
                      </ul>
                    </section>
                  )}

                  {groupedByDate.upcoming.length > 0 && (
                    <section
                      aria-label={t('pages.agenda.groups.upcoming')}
                      className="space-y-2.5"
                    >
                      <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                        <span>{t('pages.agenda.groups.upcoming')}</span>
                        <span className="rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 text-xs text-text-secondary">
                          {groupedByDate.upcoming.length}
                        </span>
                      </h2>
                      <ul className="space-y-2.5">
                        {groupedByDate.upcoming.map(renderActivityCard)}
                      </ul>
                    </section>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  {groupedByCourse.length > 1 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const keys = groupedByCourse.map((group) => group.key);
                          if (agendaCourseCollapse.areAllCollapsed(keys)) {
                            agendaCourseCollapse.expandAll();
                          } else {
                            agendaCourseCollapse.collapseAll(keys);
                          }
                        }}
                        className="rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
                      >
                        {agendaCourseCollapse.areAllCollapsed(
                          groupedByCourse.map((group) => group.key),
                        )
                          ? t('courseGroups.expandAll')
                          : t('courseGroups.collapseAll')}
                      </button>
                    </div>
                  )}
                  <div className="space-y-3">
                    {groupedByCourse.map((group) => (
                      <CollapsibleCourseGroup
                        key={group.key}
                        asSection
                        headingLevel="h2"
                        courseName={group.courseName}
                        courseColor={group.courseColor}
                        count={group.items.length}
                        expanded={agendaCourseCollapse.isExpanded(group.key)}
                        onToggle={() => agendaCourseCollapse.toggleGroup(group.key)}
                      >
                        <ul className="course-tree-list">{group.items.map(renderActivityCard)}</ul>
                      </CollapsibleCourseGroup>
                    ))}
                  </div>
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                  <span className="text-xs text-text-muted">
                    {t('pages.agenda.pagination', { page: currentPage + 1, total: totalPages })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage <= 0}
                      onClick={() => setFilter('page', currentPage - 1)}
                      className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {t('pages.agenda.prevPage')}
                    </button>
                    <button
                      type="button"
                      disabled={currentPage + 1 >= totalPages}
                      onClick={() => setFilter('page', currentPage + 1)}
                      className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {t('pages.agenda.nextPage')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ActivityFormModal
        open={createOpen}
        activity={null}
        initialMode="quick"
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
