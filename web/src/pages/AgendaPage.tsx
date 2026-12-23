import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, ChevronRight, Plus, RotateCcw } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ActivityFormModal } from '@/features/activities/ActivityFormModal';
import type { ActivityFormValues } from '@/features/activities/activitySchema';
import {
  buildActivityPayload,
  formatActivitySchedule,
} from '@/features/activities/dateTimeInput';
import { useAgendaFilters } from '@/features/agenda/useAgendaFilters';
import { useAuth } from '@/features/auth/AuthContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto } from '@/lib/api/schema';
import type { ActivityPriority, ActivityStatus, ActivityType } from '@/lib/api/types';
import {
  DEFAULT_TIMEZONE,
  isActivityOverdue,
  normalizeActivityStatus,
} from '@/lib/date/utc';

const ACTIVITY_TYPES: ActivityType[] = ['TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO'];
const ACTIVITY_PRIORITIES: ActivityPriority[] = ['ALTA', 'MEDIA', 'BAJA'];
const ACTIVITY_STATUSES: ActivityStatus[] = ['PENDIENTE', 'COMPLETADA'];

export function AgendaPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { filters, setFilter, resetFilters, activeFilterCount } = useAgendaFilters();
  const timeZone = user?.timezone || DEFAULT_TIMEZONE;

  const [activities, setActivities] = useState<ActivityDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await apiClient.GET('/activities', {
        params: { query: { page: 0, size: 50 } },
      });
      if (error || !data) {
        setLoadError(parseApiError(error, t('pages.agenda.loadError')));
        return;
      }
      setActivities(data.content);
    } catch {
      setLoadError(t('errors.network'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  const handleCreateActivity = async (values: ActivityFormValues) => {
    setCreateError(null);
    setIsCreating(true);
    try {
      const { data, error } = await apiClient.POST('/activities', {
        body: buildActivityPayload(values, timeZone),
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

  const handleToggleActivityStatus = async (item: ActivityDto) => {
    const isCompleted = normalizeActivityStatus(item.status) === 'COMPLETADA';
    setActionError(null);
    setTogglingId(item.id);
    try {
      const result = isCompleted
        ? await apiClient.POST('/activities/{id}/reopen', {
            params: { path: { id: item.id } },
          })
        : await apiClient.POST('/activities/{id}/complete', {
            params: { path: { id: item.id } },
          });
      if (result.error || !result.data) {
        setActionError(parseApiError(result.error, t('errors.generic')));
        return;
      }
      setActivities((prev) =>
        prev.map((current) => (current.id === result.data.id ? result.data : current)),
      );
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pages.agenda.title')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('pages.agenda.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/completed"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle px-3.5 py-2 text-sm font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('pages.activities.viewCompleted')}</span>
          </Link>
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
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-4 py-2.5 text-sm text-status-overdue"
        >
          {actionError}
        </div>
      )}

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-4 flex flex-wrap items-center gap-2.5">
        <input
          type="search"
          aria-label={t('filters.searchPlaceholder')}
          placeholder={t('filters.searchPlaceholder')}
          value={filters.q ?? ''}
          onChange={(e) => setFilter('q', e.target.value || undefined)}
          className="flex-1 min-w-52 rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
        />

        <select
          aria-label={t('filters.status')}
          value={filters.status ?? ''}
          onChange={(e) => setFilter('status', (e.target.value as ActivityStatus) || undefined)}
          className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
        >
          <option value="">{t('filters.allStatuses')}</option>
          {ACTIVITY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`status.${status}`)}
            </option>
          ))}
        </select>

        <select
          aria-label={t('filters.type')}
          value={filters.type ?? ''}
          onChange={(e) => setFilter('type', (e.target.value as ActivityType) || undefined)}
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
          onChange={(e) => setFilter('priority', (e.target.value as ActivityPriority) || undefined)}
          className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm"
        >
          <option value="">{t('filters.allPriorities')}</option>
          {ACTIVITY_PRIORITIES.map((prio) => (
            <option key={prio} value={prio}>
              {t(`priority.${prio}`)}
            </option>
          ))}
        </select>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer"
          >
            {t('filters.clear')} ({t('filters.activeCount', { count: activeFilterCount })})
          </button>
        )}
      </div>

      {loading && (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
          {t('pages.agenda.loading')}
        </div>
      )}

      {!loading && loadError && (
        <div
          role="alert"
          className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 text-sm text-status-overdue"
        >
          {loadError}
        </div>
      )}

      {!loading && !loadError && activities.length === 0 && (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-8 text-center space-y-3">
          <h2 className="text-base font-bold">{t('pages.agenda.emptyTitle')}</h2>
          <p className="text-sm text-text-secondary">{t('pages.agenda.emptySubtitle')}</p>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('pages.agenda.emptyCta')}</span>
          </button>
        </div>
      )}

      {!loading && !loadError && activities.length > 0 && (
        <ul className="space-y-2.5">
          {activities.map((item) => {
            const status = normalizeActivityStatus(item.status);
            const isCompleted = status === 'COMPLETADA';
            const isOverdue = !isCompleted && (item.overdue ?? isActivityOverdue(item, new Date(), timeZone));
            const isToggling = togglingId === item.id;
            return (
              <li
                key={item.id}
                className={`flex items-center gap-3 rounded-2xl bg-surface-card border p-4 transition-colors ${
                  isOverdue ? 'border-status-overdue-border' : 'border-border-subtle'
                }`}
              >
                <button
                  type="button"
                  disabled={isToggling}
                  aria-label={
                    isCompleted
                      ? t('pages.activities.reopenAria', { title: item.title })
                      : t('pages.activities.completeAria', { title: item.title })
                  }
                  onClick={() => void handleToggleActivityStatus(item)}
                  className={`shrink-0 rounded-lg p-1.5 cursor-pointer disabled:opacity-60 transition-colors ${
                    isCompleted
                      ? 'text-emerald-600 hover:bg-surface-subtle'
                      : 'text-text-muted hover:text-emerald-600 hover:bg-surface-subtle'
                  }`}
                >
                  {isCompleted ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </button>
                <Link
                  to={`/activities/${item.id}`}
                  className="flex-1 min-w-0 flex items-center justify-between gap-4 hover:opacity-85 transition-opacity"
                >
                  <div className="min-w-0 space-y-1">
                    <div
                      className={`font-semibold text-sm truncate ${
                        isCompleted ? 'line-through text-text-muted' : ''
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>
                          {formatActivitySchedule(item, timeZone, t('pages.activities.allDayBadge'))}
                        </span>
                      </span>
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
                      <span className="rounded-full bg-surface-subtle px-2 py-0.5 font-medium">
                        {t(`status.${status}`)}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-muted shrink-0" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <ActivityFormModal
        open={createOpen}
        activity={null}
        timeZone={timeZone}
        submitError={createError}
        isSubmitting={isCreating}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateActivity}
      />
    </section>
  );
}
