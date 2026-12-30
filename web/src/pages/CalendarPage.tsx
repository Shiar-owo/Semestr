import { useCallback, useMemo, useRef, useState } from 'react';
import FullCalendar, {
  type CalendarRef,
  type DateClickInfo,
  type DatesSetInfo,
  type DayCellInfo,
  type EventClickInfo,
  type EventDisplayInfo,
} from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import esLocale from '@fullcalendar/react/locales/es';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router';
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
import { useAuth } from '@/features/auth/AuthContext';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import {
  computeQueryRangeFromVisibleDates,
  getActivitiesForLocalDay,
  mapActivityToCalendarEvent,
  NEUTRAL_ACTIVITY_COLOR,
  type CalendarEventExtendedProps,
} from '@/features/calendar/calendarEvents';
import { useTheme } from '@/features/theme/ThemeContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto, CourseDto } from '@/lib/api/schema';
import {
  DEFAULT_TIMEZONE,
  formatDateOnlyInTimeZone,
  getLocalDateKey,
  isActivityOverdue,
  normalizeActivityStatus,
  resolveDateFormat,
} from '@/lib/date/utc';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useCalendarActivitiesQuery } from '@/lib/queries/useCalendarActivitiesQuery';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';

type CalendarMode = 'month' | 'week' | 'day';

const VIEW_BY_MODE: Record<CalendarMode, 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay'> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
};

const CALENDAR_PLUGINS = [dayGridPlugin, timeGridPlugin, interactionPlugin, classicThemePlugin];

function modeFromViewType(viewType: string): CalendarMode {
  if (viewType === 'timeGridWeek') {
    return 'week';
  }
  if (viewType === 'timeGridDay') {
    return 'day';
  }
  return 'month';
}

export function CalendarPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const { resolvedTheme } = useTheme();
  const queryClient = useQueryClient();
  const calendarRef = useRef<CalendarRef>(null);

  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);
  const todayKey = getLocalDateKey(new Date().toISOString(), timeZone);

  const [mode, setMode] = useState<CalendarMode>('month');
  const [rangeTitle, setRangeTitle] = useState<string>('');
  const [visibleRange, setVisibleRange] = useState<{ from: string; to: string } | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const coursesQuery = useCoursesQuery({ archived: false });
  const activitiesQuery = useCalendarActivitiesQuery({
    from: visibleRange?.from ?? null,
    to: visibleRange?.to ?? null,
    includeArchivedCourses: false,
  });

  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const activities = useMemo(() => activitiesQuery.data ?? [], [activitiesQuery.data]);

  const courseMap = useMemo(() => {
    const map = new Map<string, CourseDto>();
    for (const course of courses) {
      map.set(course.id, course);
    }
    return map;
  }, [courses]);

  const calendarEvents = useMemo(
    () =>
      activities.map((activity) =>
        mapActivityToCalendarEvent(
          activity,
          activity.courseId ? courseMap.get(activity.courseId) : undefined,
          timeZone,
        ),
      ),
    [activities, courseMap, timeZone],
  );

  const selectedActivity = useMemo(
    () => (selectedActivityId ? activities.find((item) => item.id === selectedActivityId) ?? null : null),
    [activities, selectedActivityId],
  );

  const dayActivities = useMemo(
    () => getActivitiesForLocalDay(activities, selectedDateKey, timeZone),
    [activities, selectedDateKey, timeZone],
  );

  const handleDatesSet = useCallback((info: DatesSetInfo) => {
    const nextRange = computeQueryRangeFromVisibleDates(info.start, info.end);
    setVisibleRange((prev) =>
      prev && prev.from === nextRange.from && prev.to === nextRange.to ? prev : nextRange,
    );
    setRangeTitle(info.view.title);
    setMode(modeFromViewType(info.view.type));
  }, []);

  const handleDateClick = useCallback(
    (info: DateClickInfo) => {
      const clickedKey = info.allDay
        ? info.dateStr.slice(0, 10)
        : getLocalDateKey(info.date.toISOString(), timeZone);
      setSelectedDateKey(clickedKey);
      setSelectedActivityId(null);
      setConfirmDeleteOpen(false);
      setActionError(null);
    },
    [timeZone],
  );

  const handleEventClick = useCallback(
    (info: EventClickInfo) => {
      const ext = info.event.extendedProps as Partial<CalendarEventExtendedProps>;
      const activity = ext.activity;
      if (!activity) {
        return;
      }
      setSelectedActivityId(activity.id);
      setSelectedDateKey(getLocalDateKey(activity.dueDate, timeZone));
      setConfirmDeleteOpen(false);
      setActionError(null);
    },
    [timeZone],
  );

  const handleModeChange = (nextMode: CalendarMode) => {
    setMode(nextMode);
    calendarRef.current?.getApi().changeView(VIEW_BY_MODE[nextMode]);
    trackEvent('calendar_view_changed', { mode: nextMode });
  };

  const handlePrev = () => {
    calendarRef.current?.getApi().prev();
  };

  const handleNext = () => {
    calendarRef.current?.getApi().next();
  };

  const handleToday = () => {
    calendarRef.current?.getApi().today();
    setSelectedDateKey(todayKey);
    setSelectedActivityId(null);
    setConfirmDeleteOpen(false);
  };

  const invalidateActivities = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
  };

  const openCreateForSelectedDay = () => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setEditingActivity(null);
    setFormError(null);
    setFeedbackMessage(null);
    setModalOpen(true);
  };

  const openEditActivity = (activity: ActivityDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setEditingActivity(activity);
    setFormError(null);
    setFeedbackMessage(null);
    setModalOpen(true);
  };

  const handleSubmitForm = async (
    values: ActivityFormValues,
    meta?: ActivityFormSubmitMeta,
  ) => {
    if (!isOnline) {
      setFormError(t('offline.mutationBlocked'));
      return;
    }
    setFormError(null);
    setIsSubmitting(true);
    try {
      if (editingActivity) {
        const body = buildActivityPayload(values, timeZone);
        const { data, error } = await apiClient.PATCH('/activities/{id}', {
          params: { path: { id: editingActivity.id } },
          body,
        });
        if (error || !data) {
          setFormError(parseApiError(error, t('errors.generic')));
          return;
        }
        setModalOpen(false);
        setSelectedActivityId(data.id);
        setSelectedDateKey(getLocalDateKey(data.dueDate, timeZone));
        setFeedbackMessage(t('pages.calendar.feedback.updated'));
        await invalidateActivities();
        return;
      }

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
        setFormError(parseApiError(error, t('errors.generic')));
        return;
      }
      setModalOpen(false);
      trackEvent('activity_created', {
        mode: meta?.quickMode ? 'quick' : 'full',
        allDay: values.allDay,
      });
      setSelectedActivityId(data.id);
      setSelectedDateKey(getLocalDateKey(data.dueDate, timeZone));
      setFeedbackMessage(t('pages.calendar.feedback.created'));
      await invalidateActivities();
    } catch {
      setFormError(t('errors.network'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (activity: ActivityDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    const isCompleted = normalizeActivityStatus(activity.status) === 'COMPLETADA';
    setActionError(null);
    setFeedbackMessage(null);
    setTogglingId(activity.id);
    try {
      const result = isCompleted
        ? await apiClient.POST('/activities/{id}/reopen', {
            params: { path: { id: activity.id } },
          })
        : await apiClient.POST('/activities/{id}/complete', {
            params: { path: { id: activity.id } },
          });
      if (result.error || !result.data) {
        setActionError(parseApiError(result.error, t('errors.generic')));
        return;
      }
      if (!isCompleted) {
        trackEvent('activity_completed');
      }
      setFeedbackMessage(
        isCompleted
          ? t('pages.calendar.feedback.reopened')
          : t('pages.calendar.feedback.completed'),
      );
      await invalidateActivities();
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedActivity) {
      return;
    }
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setActionError(null);
    setFeedbackMessage(null);
    setIsDeleting(true);
    try {
      const { error } = await apiClient.DELETE('/activities/{id}', {
        params: { path: { id: selectedActivity.id } },
      });
      if (error) {
        setActionError(parseApiError(error, t('errors.generic')));
        return;
      }
      setConfirmDeleteOpen(false);
      setSelectedActivityId(null);
      setFeedbackMessage(t('pages.calendar.feedback.deleted'));
      await invalidateActivities();
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setIsDeleting(false);
    }
  };

  const renderEventContent = useCallback(
    (info: EventDisplayInfo) => {
      const ext = info.event.extendedProps as Partial<CalendarEventExtendedProps>;
      const isOverdue = Boolean(ext.isOverdue);
      return (
        <div className="flex items-center gap-1 min-w-0 px-1.5 py-0.5 leading-tight overflow-hidden">
          {!info.event.allDay && info.timeText && (
            <span className="font-semibold opacity-95 shrink-0 tabular-nums">
              {info.timeText}
            </span>
          )}
          <span className="truncate font-medium">{info.event.title}</span>
          {isOverdue && (
            <span
              className="ml-auto shrink-0 rounded bg-red-600 px-1 text-[10px] font-bold text-white"
              aria-label={t('pages.calendar.legendOverdue')}
            >
              !
            </span>
          )}
        </div>
      );
    },
    [t],
  );

  const getDayCellClass = useCallback(
    (arg: DayCellInfo) => {
      if (arg.inPopover) {
        return '';
      }
      const cellKey = getLocalDateKey(arg.date.toISOString(), timeZone);
      const classes = ['semestr-cal-cell'];
      if (arg.view.type === 'dayGridMonth') {
        classes.push('semestr-cal-cell--month');
      }
      if (arg.isDisabled) {
        classes.push('semestr-cal-cell--disabled');
      }
      if (arg.isToday || cellKey === todayKey) {
        classes.push('semestr-cal-cell--today');
      }
      if (cellKey === selectedDateKey) {
        classes.push('semestr-cal-cell--selected');
      }
      if (arg.isOther) {
        classes.push('semestr-cal-cell--other');
      }
      if (arg.dow === 0 || arg.dow === 6) {
        classes.push('semestr-cal-cell--weekend');
      }
      return classes.join(' ');
    },
    [selectedDateKey, timeZone, todayKey],
  );

  const renderDayCellTopContent = useCallback(
    (info: DayCellInfo) => {
      if (!info.text) {
        return '\u00A0';
      }
      const cellKey = getLocalDateKey(info.date.toISOString(), timeZone);
      const isTodayCell = info.isToday || cellKey === todayKey;
      const isSelectedCell = cellKey === selectedDateKey;
      const classes = ['semestr-cal-day-num'];
      if (info.isOther && !isTodayCell) {
        classes.push('semestr-cal-day-num--other');
      }
      if (isTodayCell) {
        classes.push('semestr-cal-day-num--today');
      } else if (isSelectedCell) {
        classes.push('semestr-cal-day-num--selected');
      }
      return <span className={classes.join(' ')}>{info.text}</span>;
    },
    [selectedDateKey, timeZone, todayKey],
  );

  const formattedSelectedDate = formatDateOnlyInTimeZone(
    `${selectedDateKey}T12:00:00Z`,
    'UTC',
    dateFormat,
  );

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pages.calendar.title')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('pages.calendar.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/profile#ics"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary transition-colors"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{t('pages.calendar.icsAction')}</span>
          </Link>

          <div
            role="group"
            aria-label={t('pages.calendar.title')}
            className="inline-flex rounded-xl bg-surface-subtle p-1 border border-border-subtle"
          >
            {(['month', 'week', 'day'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={mode === item}
                onClick={() => handleModeChange(item)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  mode === item
                    ? 'bg-surface-card text-text-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t(`pages.calendar.modes.${item}`)}
              </button>
            ))}
          </div>
        </div>
      </header>

      {feedbackMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl bg-status-done-bg border border-status-done-border px-4 py-2.5 text-sm text-status-done"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-xs opacity-80 hover:opacity-100 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {!isOnline && !activitiesQuery.data && activitiesQuery.isPending && (
        <div
          role="status"
          data-testid="calendar-offline-uncached-notice"
          className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-4 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
        >
          {t('offline.uncachedRange')}
        </div>
      )}

      {(actionError || activitiesQuery.isError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-status-overdue-bg border border-status-overdue-border px-4 py-2.5 text-sm text-status-overdue"
        >
          <span>{actionError ?? t('pages.calendar.loadError')}</span>
          {activitiesQuery.isError && (
            <button
              type="button"
              onClick={() => void activitiesQuery.refetch()}
              className="rounded-lg border border-status-overdue-border px-2.5 py-1 text-xs font-semibold hover:opacity-80 cursor-pointer"
            >
              {t('pages.calendar.retry')}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-4 items-start">
        <div className="rounded-2xl bg-surface-card border border-border-subtle shadow-xs p-4 sm:p-5 space-y-3.5 min-w-0">
          {/* Toolbar de navegación del calendario */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              data-testid="calendar-range-nav"
              className="flex items-center gap-2 min-w-0"
            >
              <button
                type="button"
                aria-label={t('pages.calendar.nav.prev')}
                onClick={handlePrev}
                className="inline-flex items-center justify-center rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle p-2 text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight capitalize truncate text-center min-w-36 sm:min-w-44">
                {rangeTitle}
              </h2>
              <button
                type="button"
                aria-label={t('pages.calendar.nav.next')}
                onClick={handleNext}
                className="inline-flex items-center justify-center rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle p-2 text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {activitiesQuery.isFetching && (
                <span className="text-xs text-text-muted">{t('pages.calendar.loading')}</span>
              )}
              <button
                type="button"
                onClick={handleToday}
                className="rounded-xl bg-brand-600 hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-600 text-white px-3.5 py-1.5 text-xs font-semibold shadow-xs ring-1 ring-brand-500/30 dark:ring-indigo-300/40 transition-colors cursor-pointer"
              >
                {t('pages.calendar.nav.today')}
              </button>
            </div>
          </div>

          {/* Leyenda de colores de cursos (VIS-03) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary pt-2 pb-2.5 border-y border-border-subtle/70">
            <span className="font-semibold text-text-muted">{t('pages.calendar.legendTitle')}</span>
            {courses.map((course) => (
              <span
                key={course.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle border border-border-subtle px-2.5 py-0.5 font-medium"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: course.color }}
                />
                <span className="truncate max-w-36">{course.name}</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle border border-border-subtle px-2.5 py-0.5 font-medium">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: NEUTRAL_ACTIVITY_COLOR }}
              />
              <span>{t('pages.calendar.legendNoCourse')}</span>
            </span>
          </div>

          {/* Grilla FullCalendar v7 */}
          <div className="semestr-calendar-wrapper overflow-x-auto">
            <FullCalendar
              ref={calendarRef}
              plugins={CALENDAR_PLUGINS}
              initialView={VIEW_BY_MODE[mode]}
              headerToolbar={false}
              locale={esLocale}
              firstDay={1}
              timeZone={timeZone}
              colorScheme={resolvedTheme}
              height="auto"
              nowIndicator
              dayMaxEvents={3}
              allDayText={t('pages.activities.allDayBadge')}
              moreLinkText={(count) => t('pages.calendar.moreEvents', { count })}
              events={calendarEvents}
              datesSet={handleDatesSet}
              dateClick={handleDateClick}
              eventClick={handleEventClick}
              eventContent={renderEventContent}
              dayCellClass={getDayCellClass}
              dayCellTopContent={renderDayCellTopContent}
            />
          </div>
        </div>

        {/* Panel de detalle de día o actividad (VIS-04, VIS-07) */}
        <aside
          aria-label={selectedActivity ? selectedActivity.title : t('pages.calendar.dayPanel.title')}
          className="rounded-2xl bg-surface-card border border-border-subtle shadow-xs p-5 space-y-4 xl:sticky xl:top-6"
        >
          {selectedActivity ? (
            (() => {
              const isCompleted = normalizeActivityStatus(selectedActivity.status) === 'COMPLETADA';
              const isOverdue =
                !isCompleted &&
                (selectedActivity.overdue ?? isActivityOverdue(selectedActivity, new Date(), timeZone));
              const course = selectedActivity.courseId
                ? courseMap.get(selectedActivity.courseId)
                : undefined;
              const isToggling = togglingId === selectedActivity.id;

              return (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedActivityId(null);
                      setConfirmDeleteOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t('pages.calendar.detailPanel.backToDay')}</span>
                  </button>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                          isCompleted
                            ? 'bg-status-done-bg border-status-done-border text-status-done'
                            : isOverdue
                              ? 'bg-status-overdue-bg border-status-overdue-border text-status-overdue'
                              : 'bg-status-pending-bg border-status-pending-border text-status-pending'
                        }`}
                      >
                        {isCompleted
                          ? t('status.COMPLETADA')
                          : isOverdue
                            ? t('status.ATRASADA')
                            : t('status.PENDIENTE')}
                      </span>
                      <span className="rounded-full bg-surface-subtle border border-border-subtle px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                        {t(`activityType.${selectedActivity.type}`)}
                      </span>
                      <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                        {t(`priority.${selectedActivity.priority}`)}
                      </span>
                    </div>

                    <h3
                      className={`text-lg font-bold tracking-tight ${
                        isCompleted ? 'line-through text-text-muted' : ''
                      }`}
                    >
                      {selectedActivity.title}
                    </h3>
                  </div>

                  <dl className="space-y-2.5 text-xs border-t border-border-subtle pt-3">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-text-muted">{t('pages.calendar.detailPanel.scheduleLabel')}</dt>
                      <dd className="font-medium text-right">
                        {formatActivitySchedule(
                          selectedActivity,
                          timeZone,
                          t('pages.activities.allDayBadge'),
                          dateFormat,
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-text-muted">{t('pages.calendar.detailPanel.courseLabel')}</dt>
                      <dd className="font-medium inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: course?.color || NEUTRAL_ACTIVITY_COLOR }}
                        />
                        <span>{course?.name ?? t('pages.calendar.legendNoCourse')}</span>
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-1 border-t border-border-subtle pt-3">
                    <div className="text-xs text-text-muted">
                      {t('pages.calendar.detailPanel.descriptionLabel')}
                    </div>
                    <p className="text-sm text-text-secondary whitespace-pre-wrap break-words">
                      {selectedActivity.description || t('pages.calendar.detailPanel.noDescription')}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border-subtle">
                    <button
                      type="button"
                      disabled={isToggling || !isOnline}
                      title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                      onClick={() => void handleToggleStatus(selectedActivity)}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                        isCompleted
                          ? 'border border-border-subtle bg-surface-subtle text-text-primary hover:bg-surface-canvas'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{t('pages.activities.reopenAction')}</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('pages.activities.completeAction')}</span>
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!isOnline}
                        title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                        onClick={() => openEditActivity(selectedActivity)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{t('pages.activities.edit')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isOnline}
                        title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                        onClick={() => setConfirmDeleteOpen((prev) => !prev)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-status-overdue-border bg-status-overdue-bg text-status-overdue hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('pages.activities.delete')}</span>
                      </button>
                    </div>

                    {confirmDeleteOpen && (
                      <div className="rounded-xl border border-status-overdue-border bg-status-overdue-bg p-3 space-y-2.5">
                        <p className="text-xs text-status-overdue font-medium">
                          {t('pages.calendar.detailPanel.confirmDeletePrompt', {
                            title: selectedActivity.title,
                          })}
                        </p>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteOpen(false)}
                            className="rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1 text-xs font-semibold cursor-pointer"
                          >
                            {t('pages.activities.cancel')}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteSelected()}
                            className="rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white px-2.5 py-1 text-xs font-semibold cursor-pointer"
                          >
                            {isDeleting
                              ? t('pages.activities.deleting')
                              : t('pages.activities.confirmDelete')}
                          </button>
                        </div>
                      </div>
                    )}

                    <Link
                      to={`/activities/${selectedActivity.id}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-brand-text hover:bg-brand-50 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('pages.calendar.detailPanel.viewFullPage')}</span>
                    </Link>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    <span>{t('pages.calendar.dayPanel.title')}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <h3 className="text-base font-bold">{formattedSelectedDate}</h3>
                    {selectedDateKey === todayKey && (
                      <span className="rounded-full bg-brand-600 dark:bg-brand-500 text-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                        {t('pages.calendar.dayPanel.todayBadge')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted">
                    {t('pages.calendar.dayPanel.count', { count: dayActivities.length })}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!isOnline}
                  title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                  onClick={openCreateForSelectedDay}
                  className="inline-flex items-center gap-1 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('pages.calendar.dayPanel.createHere')}</span>
                </button>
              </div>

              {dayActivities.length === 0 ? (
                <div className="rounded-xl bg-surface-subtle/70 border border-dashed border-border-subtle p-4 text-center text-xs text-text-muted">
                  {t('pages.calendar.dayPanel.empty')}
                </div>
              ) : (
                <ul className="space-y-2">
                  {dayActivities.map((item) => {
                    const isCompleted = normalizeActivityStatus(item.status) === 'COMPLETADA';
                    const isOverdue =
                      !isCompleted && (item.overdue ?? isActivityOverdue(item, new Date(), timeZone));
                    const course = item.courseId ? courseMap.get(item.courseId) : undefined;
                    const color = course?.color || NEUTRAL_ACTIVITY_COLOR;

                    return (
                      <li
                        key={item.id}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 transition-colors ${
                          isOverdue
                            ? 'border-status-overdue-border bg-status-overdue-bg/40 hover:bg-status-overdue-bg/60'
                            : 'border-border-subtle bg-surface-subtle/50 hover:bg-surface-subtle'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedActivityId(item.id);
                            setConfirmDeleteOpen(false);
                          }}
                          className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <span
                              className={`text-sm font-semibold truncate ${
                                isCompleted ? 'line-through text-text-muted' : ''
                              }`}
                            >
                              {item.title}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-text-muted pl-4">
                            <span className="inline-flex items-center gap-1">
                              <CalendarClock className="w-3 h-3" />
                              <span>
                                {formatActivitySchedule(
                                  item,
                                  timeZone,
                                  t('pages.activities.allDayBadge'),
                                  dateFormat,
                                )}
                              </span>
                            </span>
                            {isOverdue && (
                              <span className="rounded-full bg-status-overdue-bg text-status-overdue px-1.5 py-0.5 font-semibold">
                                {t('pages.activities.overdueBadge')}
                              </span>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={togglingId === item.id || !isOnline}
                          title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                          aria-label={
                            isCompleted
                              ? t('pages.activities.reopenAria', { title: item.title })
                              : t('pages.activities.completeAria', { title: item.title })
                          }
                          onClick={() => void handleToggleStatus(item)}
                          className={`shrink-0 rounded-lg border p-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isCompleted
                              ? 'border-border-subtle bg-surface-card text-text-secondary hover:text-text-primary'
                              : 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          {isCompleted ? (
                            <RotateCcw className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>

      <ActivityFormModal
        open={modalOpen}
        activity={editingActivity}
        initialMode={editingActivity ? 'full' : 'quick'}
        defaultDateKey={editingActivity ? undefined : selectedDateKey}
        timeZone={timeZone}
        dateFormat={dateFormat}
        submitError={formError}
        isSubmitting={isSubmitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitForm}
      />
    </section>
  );
}
