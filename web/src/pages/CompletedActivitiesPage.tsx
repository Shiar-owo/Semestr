import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CheckCircle2, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatActivitySchedule } from '@/features/activities/dateTimeInput';
import { useAuth } from '@/features/auth/AuthContext';
import { OfflineUncachedCard } from '@/features/offline/OfflineUncachedCard';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto, PagedActivitiesDto } from '@/lib/api/schema';
import { DEFAULT_TIMEZONE, formatUtcInTimeZone, resolveDateFormat } from '@/lib/date/utc';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useCompletedActivitiesQuery } from '@/lib/queries/useCompletedActivitiesQuery';

export function CompletedActivitiesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);

  const completedQuery = useCompletedActivitiesQuery();
  const activities = completedQuery.data?.content ?? [];
  const showUncachedOffline = !isOnline && !completedQuery.data && completedQuery.isPending;
  const loading = !showUncachedOffline && completedQuery.isLoading;
  const loadError =
    !showUncachedOffline && completedQuery.isError
      ? completedQuery.error.message || t('pages.completed.loadError')
      : null;

  const [actionError, setActionError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [reopeningId, setReopeningId] = useState<string | null>(null);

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
      queryClient.setQueryData<PagedActivitiesDto>(queryKeys.activitiesCompleted(), (prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.filter((item) => item.id !== activity.id),
              totalElements: Math.max(0, prev.totalElements - 1),
            }
          : prev,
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

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('pages.completed.title')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('pages.completed.subtitle')}</p>
      </div>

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

      {!showUncachedOffline && !loading && loadError && (
        <div
          role="alert"
          className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 text-sm text-status-overdue"
        >
          {loadError}
        </div>
      )}

      {!showUncachedOffline && !loading && !loadError && activities.length === 0 && (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-8 text-center space-y-2">
          <h2 className="text-base font-bold">{t('pages.completed.emptyTitle')}</h2>
          <p className="text-sm text-text-secondary">{t('pages.completed.emptySubtitle')}</p>
        </div>
      )}

      {!showUncachedOffline && !loading && !loadError && activities.length > 0 && (
        <ul className="space-y-2.5">
          {activities.map((item) => {
            const isReopening = reopeningId === item.id;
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
          })}
        </ul>
      )}
    </section>
  );
}
