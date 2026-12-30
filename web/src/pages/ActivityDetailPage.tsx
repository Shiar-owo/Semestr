import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flag,
  Pencil,
  RotateCcw,
  Tag,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ActivityForm } from '@/features/activities/ActivityForm';
import type { ActivityFormValues } from '@/features/activities/activitySchema';
import {
  buildActivityPayload,
  formatActivitySchedule,
} from '@/features/activities/dateTimeInput';
import { useAuth } from '@/features/auth/AuthContext';
import { OfflineUncachedCard } from '@/features/offline/OfflineUncachedCard';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import {
  DEFAULT_TIMEZONE,
  formatUtcInTimeZone,
  isActivityOverdue,
  normalizeActivityStatus,
  resolveDateFormat,
} from '@/lib/date/utc';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';
import {
  ActivityNotFoundError,
  useActivityDetailQuery,
} from '@/lib/queries/useActivityDetailQuery';
import { useCourseDetailQuery } from '@/lib/queries/useCourseDetailQuery';

export function ActivityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);

  const activityQuery = useActivityDetailQuery(id);
  const activity = activityQuery.data ?? null;
  const courseQuery = useCourseDetailQuery(activity?.courseId);
  const course = courseQuery.data ?? null;

  const showUncachedOffline = !isOnline && !activity && activityQuery.isPending;
  const notFound = !id || activityQuery.error instanceof ActivityNotFoundError;
  const loading = !showUncachedOffline && !activity && activityQuery.isLoading;
  const loadError =
    !showUncachedOffline && activityQuery.isError && !notFound
      ? activityQuery.error.message || t('pages.activities.detail.loadError')
      : null;

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSaveEdit = async (values: ActivityFormValues) => {
    if (!activity) {
      return;
    }
    if (!isOnline) {
      setFormError(t('offline.mutationBlocked'));
      return;
    }
    setFormError(null);
    setIsSubmitting(true);
    try {
      const { data, error } = await apiClient.PATCH('/activities/{id}', {
        params: { path: { id: activity.id } },
        body: buildActivityPayload(values, timeZone),
      });
      if (error || !data) {
        setFormError(parseApiError(error, t('errors.generic')));
        return;
      }
      queryClient.setQueryData(queryKeys.activityDetail(activity.id), data);
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'activities' && query.queryKey[1] !== 'detail',
      });
      setStatusMessage(t('pages.activities.updatedSuccess'));
      setIsEditing(false);
    } catch {
      setFormError(t('errors.network'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activity) {
      return;
    }
    if (!isOnline) {
      setDeleteError(t('offline.mutationBlocked'));
      return;
    }
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const { error, response } = await apiClient.DELETE('/activities/{id}', {
        params: { path: { id: activity.id } },
      });
      if (!response.ok || error) {
        setDeleteError(parseApiError(error, t('errors.generic')));
        return;
      }
      queryClient.removeQueries({ queryKey: queryKeys.activityDetail(activity.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
      navigate('/agenda', { replace: true });
    } catch {
      setDeleteError(t('errors.network'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!activity) {
      return;
    }
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    const isCompleted = normalizeActivityStatus(activity.status) === 'COMPLETADA';
    setActionError(null);
    setStatusMessage(null);
    setIsTogglingStatus(true);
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
      queryClient.setQueryData(queryKeys.activityDetail(activity.id), result.data);
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'activities' && query.queryKey[1] !== 'detail',
      });
      setStatusMessage(
        isCompleted
          ? t('pages.activities.reopenedSuccess')
          : t('pages.activities.completedSuccess'),
      );
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const renderReminderLabel = (minutes: number | null | undefined): string => {
    if (minutes === null || minutes === undefined) {
      return t('pages.activities.detail.reminderDefault');
    }
    const key = `pages.profile.reminderOptions.${minutes}`;
    const translated = t(key);
    if (translated !== key) {
      return translated;
    }
    return t('pages.profile.reminderCustomMinutes', { count: minutes });
  };

  if (showUncachedOffline) {
    return (
      <section className="space-y-4">
        <Link
          to="/agenda"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('pages.activities.backToAgenda')}</span>
        </Link>
        <OfflineUncachedCard />
      </section>
    );
  }

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
          {t('pages.activities.detail.loading')}
        </div>
      </section>
    );
  }

  if (notFound) {
    return (
      <section className="space-y-4">
        <Link
          to="/agenda"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('pages.activities.backToAgenda')}</span>
        </Link>
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-8 text-center space-y-2">
          <h1 className="text-xl font-bold">{t('pages.activities.detail.notFoundTitle')}</h1>
          <p className="text-sm text-text-secondary">
            {t('pages.activities.detail.notFoundSubtitle')}
          </p>
        </div>
      </section>
    );
  }

  if (loadError || !activity) {
    return (
      <section className="space-y-4">
        <Link
          to="/agenda"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('pages.activities.backToAgenda')}</span>
        </Link>
        <div
          role="alert"
          className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 text-sm text-status-overdue"
        >
          {loadError || t('pages.activities.detail.loadError')}
        </div>
      </section>
    );
  }

  const normalizedStatus = normalizeActivityStatus(activity.status);
  const isCompleted = normalizedStatus === 'COMPLETADA';
  const isOverdue = !isCompleted && (activity.overdue ?? isActivityOverdue(activity, new Date(), timeZone));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/agenda"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('pages.activities.backToAgenda')}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isTogglingStatus || isEditing || !isOnline}
            title={isOnline ? undefined : t('offline.readOnlyActionHint')}
            onClick={() => void handleToggleStatus()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isCompleted
                ? 'border border-border-subtle bg-surface-card hover:bg-surface-subtle'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isCompleted ? (
              <RotateCcw className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>
              {isTogglingStatus
                ? isCompleted
                  ? t('pages.activities.reopening')
                  : t('pages.activities.completing')
                : isCompleted
                  ? t('pages.activities.reopenAction')
                  : t('pages.activities.completeAction')}
            </span>
          </button>
          {!isEditing && (
            <button
              type="button"
              disabled={!isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              onClick={() => {
                if (!isOnline) return;
                setFormError(null);
                setStatusMessage(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed px-3.5 py-2 text-sm font-semibold cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>{t('pages.activities.edit')}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!isOnline}
            title={isOnline ? undefined : t('offline.readOnlyActionHint')}
            onClick={() => {
              if (!isOnline) return;
              setDeleteError(null);
              setConfirmDeleteOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-status-overdue-border bg-status-overdue-bg text-status-overdue hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed px-3.5 py-2 text-sm font-semibold cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('pages.activities.delete')}</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-4 py-2.5 text-sm text-status-overdue"
        >
          {actionError}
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

      <article className="rounded-2xl bg-surface-card border border-border-subtle p-6 space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-surface-subtle border border-border-subtle px-2.5 py-0.5 text-xs font-semibold">
              {t(`status.${normalizedStatus}`)}
            </span>
            {isOverdue && (
              <span className="inline-flex items-center rounded-full bg-status-overdue-bg border border-status-overdue-border text-status-overdue px-2.5 py-0.5 text-xs font-semibold">
                {t('pages.activities.overdueBadge')}
              </span>
            )}
            {activity.allDay && (
              <span className="inline-flex items-center rounded-full bg-brand-50 text-brand-text px-2.5 py-0.5 text-xs font-semibold">
                {t('pages.activities.allDayBadge')}
              </span>
            )}
            {isEditing && (
              <span className="inline-flex items-center rounded-full bg-brand-600 dark:bg-brand-500 text-white px-2.5 py-0.5 text-xs font-semibold">
                {t('pages.activities.editTitle')}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight">{activity.title}</h1>
        </header>

        {isEditing ? (
          <div className="pt-4 border-t border-border-subtle">
            <ActivityForm
              activity={activity}
              initialMode="full"
              timeZone={timeZone}
              dateFormat={dateFormat}
              submitError={formError}
              isSubmitting={isSubmitting}
              onCancel={() => {
                setFormError(null);
                setIsEditing(false);
              }}
              onSubmit={handleSaveEdit}
            />
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border-subtle">
              <div className="flex items-start gap-3">
                <CalendarClock className="w-4 h-4 mt-0.5 text-text-muted shrink-0" />
                <div>
                  <dt className="text-xs font-semibold text-text-muted">
                    {t('pages.activities.detail.dueDateLabel')}
                  </dt>
                  <dd className="text-sm font-medium mt-0.5">
                    {formatActivitySchedule(
                      activity,
                      timeZone,
                      t('pages.activities.allDayBadge'),
                      dateFormat,
                    )}
                  </dd>
                </div>
              </div>

              {!activity.allDay && (
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 mt-0.5 text-text-muted shrink-0" />
                  <div>
                    <dt className="text-xs font-semibold text-text-muted">
                      {t('pages.activities.detail.endDateLabel')}
                    </dt>
                    <dd className="text-sm font-medium mt-0.5">
                      {activity.endDate ? (
                        formatUtcInTimeZone(activity.endDate, timeZone, dateFormat)
                      ) : (
                        <span className="text-text-muted font-normal">
                          {t('pages.activities.detail.noEndDate')}
                        </span>
                      )}
                    </dd>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <BookOpen className="w-4 h-4 mt-0.5 text-text-muted shrink-0" />
                <div>
                  <dt className="text-xs font-semibold text-text-muted">
                    {t('pages.activities.detail.courseLabel')}
                  </dt>
                  <dd className="text-sm font-medium mt-0.5">
                    {course ? (
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: course.color }}
                        />
                        <span>{course.name}</span>
                      </span>
                    ) : (
                      <span className="text-text-muted">{t('pages.activities.noCourse')}</span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Tag className="w-4 h-4 mt-0.5 text-text-muted shrink-0" />
                <div>
                  <dt className="text-xs font-semibold text-text-muted">
                    {t('pages.activities.detail.typeLabel')}
                  </dt>
                  <dd className="text-sm font-medium mt-0.5">
                    {t(`activityType.${activity.type}`)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Flag className="w-4 h-4 mt-0.5 text-text-muted shrink-0" />
                <div>
                  <dt className="text-xs font-semibold text-text-muted">
                    {t('pages.activities.detail.priorityLabel')}
                  </dt>
                  <dd className="mt-0.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        activity.priority === 'ALTA'
                          ? 'bg-priority-high-bg text-priority-high'
                          : activity.priority === 'MEDIA'
                            ? 'bg-priority-medium-bg text-priority-medium'
                            : 'bg-priority-low-bg text-priority-low'
                      }`}
                    >
                      {t(`priority.${activity.priority}`)}
                    </span>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 mt-0.5 text-text-muted shrink-0" />
                <div>
                  <dt className="text-xs font-semibold text-text-muted">
                    {t('pages.activities.detail.reminderLabel')}
                  </dt>
                  <dd className="text-sm mt-0.5">
                    {renderReminderLabel(activity.remindBeforeMinutes)}
                  </dd>
                </div>
              </div>

              {activity.completedAt && (
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
                  <div>
                    <dt className="text-xs font-semibold text-text-muted">
                      {t('pages.activities.detail.completedAtLabel')}
                    </dt>
                    <dd className="text-sm font-medium mt-0.5">
                      {formatUtcInTimeZone(activity.completedAt, timeZone, dateFormat)}
                    </dd>
                  </div>
                </div>
              )}
            </dl>

            <div className="pt-4 border-t border-border-subtle space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                {t('pages.activities.detail.descriptionLabel')}
              </h2>
              <p className="text-sm text-text-secondary whitespace-pre-wrap">
                {activity.description || t('pages.activities.noDescription')}
              </p>
            </div>

            {(activity.createdAt || activity.updatedAt) && (
              <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-6 text-xs text-text-muted">
                {activity.createdAt && (
                  <span>
                    {t('pages.activities.detail.createdAtLabel')}:{' '}
                    {formatUtcInTimeZone(activity.createdAt, timeZone, dateFormat)}
                  </span>
                )}
                {activity.updatedAt && (
                  <span>
                    {t('pages.activities.detail.updatedAtLabel')}:{' '}
                    {formatUtcInTimeZone(activity.updatedAt, timeZone, dateFormat)}
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </article>

      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="presentation"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-activity-title"
            className="w-full max-w-md rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-xl space-y-4"
          >
            <h2 id="delete-activity-title" className="text-lg font-bold">
              {t('pages.activities.deleteTitle')}
            </h2>
            <p className="text-sm text-text-secondary">
              {t('pages.activities.deleteMessage', { title: activity.title })}
            </p>
            {deleteError && (
              <div
                role="alert"
                className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
              >
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer"
              >
                {t('pages.activities.cancel')}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-xl bg-status-overdue text-white px-4 py-2 text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {isDeleting
                  ? t('pages.activities.deleting')
                  : t('pages.activities.confirmDelete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
