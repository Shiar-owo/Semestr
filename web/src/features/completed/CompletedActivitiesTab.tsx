import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CheckCircle2, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatActivitySchedule } from '@/features/activities/dateTimeInput';
import { CollapsibleCourseGroup } from '@/features/agenda/CollapsibleCourseGroup';
import { useCollapsibleGroups } from '@/features/agenda/useCollapsibleGroups';
import { useAuth } from '@/features/auth/AuthContext';
import {
  groupCompletedByCourse,
  groupCompletedByWeek,
  localDateRangeToUtcBounds,
  type CompletedCourseGroup,
  type CompletedWeekGroup,
} from '@/features/completed/groupCompletedActivities';
import { OfflineUncachedCard } from '@/features/offline/OfflineUncachedCard';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto, CourseDto, PagedActivitiesDto } from '@/lib/api/schema';
import { DEFAULT_TIMEZONE, formatUtcInTimeZone, resolveDateFormat } from '@/lib/date/utc';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useCompletedActivitiesQuery } from '@/lib/queries/useCompletedActivitiesQuery';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';

export function CompletedActivitiesTab() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);

  const [groupByWeek, setGroupByWeek] = useState(true);
  const [groupByCourse, setGroupByCourse] = useState(false);
  const completedCourseCollapse = useCollapsibleGroups();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);

  const [actionError, setActionError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [reopeningId, setReopeningId] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [debouncedSearch, searchInput]);

  const dateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);
  const utcBounds = useMemo(
    () =>
      dateRangeInvalid ? {} : localDateRangeToUtcBounds(fromDate, toDate, timeZone),
    [dateRangeInvalid, fromDate, timeZone, toDate],
  );

  // Traer todos los cursos (activos y archivados) para conservar etiqueta y color en completadas.
  const coursesQuery = useCoursesQuery();
  const completedQuery = useCompletedActivitiesQuery({
    q: debouncedSearch || undefined,
    courseId: courseFilter || undefined,
    from: utcBounds.from,
    to: utcBounds.to,
    page,
    size: 50,
    enabled: !dateRangeInvalid,
  });

  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const courseMap = useMemo(() => {
    const map = new Map<string, CourseDto>();
    for (const course of courses) {
      map.set(course.id, course);
    }
    return map;
  }, [courses]);

  const activities = useMemo(
    () => completedQuery.data?.content ?? [],
    [completedQuery.data?.content],
  );
  const totalPages = completedQuery.data?.totalPages ?? 0;

  const hasActiveFilters = Boolean(
    searchInput.trim() || debouncedSearch || courseFilter || fromDate || toDate,
  );
  const showUncachedOffline =
    !dateRangeInvalid && !isOnline && !completedQuery.data && completedQuery.isPending;
  const loading = !dateRangeInvalid && !showUncachedOffline && completedQuery.isLoading;
  const loadError =
    !dateRangeInvalid && !showUncachedOffline && completedQuery.isError
      ? completedQuery.error.message || t('pages.completed.loadError')
      : null;

  const noCourseLabel = t('pages.completed.noCourse');
  const weekGroups = useMemo<CompletedWeekGroup[]>(
    () =>
      groupByWeek
        ? groupCompletedByWeek(activities, courseMap, noCourseLabel, timeZone)
        : [],
    [activities, courseMap, groupByWeek, noCourseLabel, timeZone],
  );
  const courseGroups = useMemo<CompletedCourseGroup[]>(
    () =>
      !groupByWeek && groupByCourse
        ? groupCompletedByCourse(activities, courseMap, noCourseLabel)
        : [],
    [activities, courseMap, groupByCourse, groupByWeek, noCourseLabel],
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseFilter('');
    setFromDate('');
    setToDate('');
    setPage(0);
  };

  const handleReopen = async (activity: ActivityDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setActionError(null);
    setStatusMessage(null);
    setReopeningId(activity.id);
    try {
      const { data, error } = await apiClient.POST('/activities/{id}/reopen', {
        params: { path: { id: activity.id } },
      });
      if (error || !data) {
        setActionError(parseApiError(error, t('errors.generic')));
        return;
      }
      queryClient.setQueriesData<PagedActivitiesDto>(
        { queryKey: ['activities', 'completed'] },
        (prev) => {
          if (!prev) {
            return prev;
          }
          const hadItem = prev.content.some((item) => item.id === activity.id);
          if (!hadItem) {
            return prev;
          }
          return {
            ...prev,
            content: prev.content.filter((item) => item.id !== activity.id),
            totalElements: Math.max(0, prev.totalElements - 1),
          };
        },
      );
      queryClient.setQueryData(queryKeys.activityDetail(activity.id), data);
      void queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'activities' && query.queryKey[1] !== 'completed',
      });
      setStatusMessage(t('pages.completed.reopenedSuccess'));
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setReopeningId(null);
    }
  };

  const getWeekHeading = (week: CompletedWeekGroup): string => {
    if (week.kind === 'current') {
      return t('pages.completed.weekCurrent');
    }
    if (week.kind === 'previous') {
      return t('pages.completed.weekPrevious');
    }
    return t('pages.completed.weekRange', { range: week.rangeLabel });
  };

  const renderActivityCard = (item: ActivityDto) => {
    const isReopening = reopeningId === item.id;
    const course = item.courseId ? courseMap.get(item.courseId) : undefined;

    return (
      <li
        key={item.id}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-card border border-border-subtle p-4"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <Link
            to={`/activities/${item.id}`}
            className="font-semibold text-sm line-through text-text-secondary hover:text-text-primary block truncate"
          >
            {item.title}
          </Link>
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
            {item.completedAt && (
              <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                {t('pages.completed.completedAt', {
                  date: formatUtcInTimeZone(item.completedAt, timeZone, dateFormat),
                })}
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

        <button
          type="button"
          disabled={isReopening || !isOnline}
          title={isOnline ? undefined : t('offline.readOnlyActionHint')}
          aria-label={t('pages.completed.reopenAria', { title: item.title })}
          onClick={() => void handleReopen(item)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>
            {isReopening
              ? t('pages.activities.reopening')
              : t('pages.activities.reopenAction')}
          </span>
        </button>
      </li>
    );
  };

  const renderCourseGroupSection = (
    group: CompletedCourseGroup,
    headingLevel: 'h2' | 'h3',
    collapseKey: string,
    asSection: boolean,
  ) => (
    <CollapsibleCourseGroup
      key={collapseKey}
      asSection={asSection}
      headingLevel={headingLevel}
      courseName={group.courseName}
      courseColor={group.courseColor}
      count={group.items.length}
      archived={group.archived}
      archivedLabel={t('pages.courses.archivedBadge')}
      expanded={completedCourseCollapse.isExpanded(collapseKey)}
      onToggle={() => completedCourseCollapse.toggleGroup(collapseKey)}
    >
      <ul className="course-tree-list">{group.items.map(renderActivityCard)}</ul>
    </CollapsibleCourseGroup>
  );

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda, agrupación y filtros */}
      <div className="rounded-2xl bg-surface-card border border-border-subtle p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            aria-label={t('pages.completed.searchPlaceholder')}
            placeholder={t('pages.completed.searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="flex-1 min-w-52 rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
          />

          <div
            role="group"
            aria-label={t('pages.completed.groupByLabel')}
            className="inline-flex items-center gap-1 rounded-xl bg-surface-subtle p-1 border border-border-subtle"
          >
            <span className="px-2 text-xs font-semibold text-text-muted hidden sm:inline">
              {t('pages.completed.groupByLabel')}:
            </span>
            <button
              type="button"
              aria-pressed={groupByWeek}
              onClick={() => setGroupByWeek((prev) => !prev)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                groupByWeek
                  ? 'bg-brand-600 dark:bg-brand-500 text-white shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {t('pages.completed.groupByWeek')}
            </button>
            <button
              type="button"
              aria-pressed={groupByCourse}
              onClick={() => setGroupByCourse((prev) => !prev)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                groupByCourse
                  ? 'bg-violet-600 dark:bg-violet-500 text-white shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {t('pages.completed.groupByCourse')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={t('pages.completed.courseFilter')}
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(0);
            }}
            className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
          >
            <option value="">{t('pages.completed.allCourses')}</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.archived
                  ? t('pages.completed.archivedCourseSuffix', { name: course.name })
                  : course.name}
              </option>
            ))}
          </select>

          <div
            className="flex flex-wrap items-center gap-2"
            title={t('pages.completed.dateRangeHint')}
          >
            <div className="inline-flex items-center gap-1.5">
              <label
                htmlFor="completed-date-from"
                className="text-xs font-semibold text-text-muted"
              >
                {t('pages.completed.dateFromLabel')}
              </label>
              <input
                id="completed-date-from"
                type="date"
                value={fromDate}
                title={t('pages.completed.dateRangeHint')}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(0);
                }}
                className="rounded-lg border border-border-subtle bg-surface-subtle px-2.5 py-1.5 text-sm"
              />
            </div>

            <div className="inline-flex items-center gap-1.5">
              <label
                htmlFor="completed-date-to"
                className="text-xs font-semibold text-text-muted"
              >
                {t('pages.completed.dateToLabel')}
              </label>
              <input
                id="completed-date-to"
                type="date"
                value={toDate}
                title={t('pages.completed.dateRangeHint')}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(0);
                }}
                className="rounded-lg border border-border-subtle bg-surface-subtle px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="rounded-lg border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer ml-auto"
            >
              {t('pages.completed.clearFilters')}
            </button>
          )}
        </div>
      </div>

      {dateRangeInvalid && (
        <div
          role="alert"
          className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-4 py-2.5 text-sm text-status-overdue"
        >
          {t('pages.completed.dateRangeInvalid')}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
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
          {t('pages.completed.loading')}
        </div>
      )}

      {!dateRangeInvalid && !showUncachedOffline && !loading && loadError && (
        <div
          role="alert"
          className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 text-sm text-status-overdue"
        >
          {loadError}
        </div>
      )}

      {!dateRangeInvalid && !showUncachedOffline && !loading && !loadError && activities.length === 0 && (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-8 text-center space-y-3">
          {hasActiveFilters ? (
            <>
              <h2 className="text-base font-bold">{t('pages.completed.emptyFilteredTitle')}</h2>
              <p className="text-sm text-text-secondary">
                {t('pages.completed.emptyFilteredSubtitle')}
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold hover:bg-surface-subtle cursor-pointer"
              >
                {t('pages.completed.clearFilters')}
              </button>
            </>
          ) : (
            <>
              <h2 className="text-base font-bold">{t('pages.completed.emptyTitle')}</h2>
              <p className="text-sm text-text-secondary">{t('pages.completed.emptySubtitle')}</p>
            </>
          )}
        </div>
      )}

      {!dateRangeInvalid && !showUncachedOffline && !loading && !loadError && activities.length > 0 && (
        <div className="space-y-6">
          {groupByWeek
            ? weekGroups.map((week) => {
                const heading = getWeekHeading(week);
                return (
                  <section key={week.weekStartKey} aria-label={heading} className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle pb-1.5">
                      <h2 className="text-sm font-bold text-text-primary">{heading}</h2>
                      {(week.kind === 'current' || week.kind === 'previous') && (
                        <span className="text-xs text-text-muted">{week.rangeLabel}</span>
                      )}
                      <span className="rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 text-xs font-semibold text-text-secondary">
                        {week.items.length}
                      </span>
                    </div>
                    {groupByCourse ? (
                      <div className="space-y-3">
                        {week.courseGroups.map((courseGroup) =>
                          renderCourseGroupSection(
                            courseGroup,
                            'h3',
                            `${week.weekStartKey}:${courseGroup.key}`,
                            false,
                          ),
                        )}
                      </div>
                    ) : (
                      <ul className="space-y-2.5">{week.items.map(renderActivityCard)}</ul>
                    )}
                  </section>
                );
              })
            : groupByCourse
              ? (
                <div className="space-y-4">
                  {courseGroups.length > 1 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const keys = courseGroups.map((group) => group.key);
                          if (completedCourseCollapse.areAllCollapsed(keys)) {
                            completedCourseCollapse.expandAll();
                          } else {
                            completedCourseCollapse.collapseAll(keys);
                          }
                        }}
                        className="rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
                      >
                        {completedCourseCollapse.areAllCollapsed(
                          courseGroups.map((group) => group.key),
                        )
                          ? t('courseGroups.expandAll')
                          : t('courseGroups.collapseAll')}
                      </button>
                    </div>
                  )}
                  <div className="space-y-3">
                    {courseGroups.map((courseGroup) =>
                      renderCourseGroupSection(courseGroup, 'h2', courseGroup.key, true),
                    )}
                  </div>
                </div>
              )
              : (
                <ul className="space-y-2.5">{activities.map(renderActivityCard)}</ul>
              )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
              <span className="text-xs text-text-muted">
                {t('pages.completed.pagination', { page: page + 1, total: totalPages })}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 0}
                  onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                  className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {t('pages.completed.prevPage')}
                </button>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {t('pages.completed.nextPage')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
