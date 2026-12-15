import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type CalendarMode = 'month' | 'week' | 'day';

export function CalendarPage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<CalendarMode>('month');

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pages.calendar.title')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('pages.calendar.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer"
          >
            {t('pages.calendar.icsAction')}
          </button>
          <div className="inline-flex rounded-lg bg-surface-subtle p-1 border border-border-subtle">
            {(['month', 'week', 'day'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === item
                    ? 'bg-surface-card text-text-primary shadow-xs'
                    : 'text-text-secondary'
                }`}
              >
                {t(`pages.calendar.modes.${item}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
        {t(`pages.calendar.modes.${mode}`)}
      </div>
    </section>
  );
}
