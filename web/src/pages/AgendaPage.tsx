import { useTranslation } from 'react-i18next';
import { useAgendaFilters } from '@/features/agenda/useAgendaFilters';
import type { ActivityPriority, ActivityStatus, ActivityType } from '@/lib/api/types';

const ACTIVITY_TYPES: ActivityType[] = ['TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO'];
const ACTIVITY_PRIORITIES: ActivityPriority[] = ['ALTA', 'MEDIA', 'BAJA'];
const ACTIVITY_STATUSES: ActivityStatus[] = ['PENDIENTE', 'COMPLETADA'];

export function AgendaPage() {
  const { t } = useTranslation();
  const { filters, setFilter, resetFilters, activeFilterCount } = useAgendaFilters();

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('pages.agenda.title')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('pages.agenda.subtitle')}</p>
      </div>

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

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
        {t('pages.agenda.evolutionHint')}
      </div>
    </section>
  );
}
