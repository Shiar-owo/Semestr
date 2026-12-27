import { useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Link2,
  ListTodo,
  RefreshCw,
  ShieldCheck,
  Trash2,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

type PreviewTab = 'today' | 'calendar' | 'sync';

const PREVIEW_TABS: ReadonlyArray<{
  id: PreviewTab;
  labelKey: string;
  icon: typeof CheckCircle2;
}> = [
  { id: 'today', labelKey: 'landing.preview.tabs.today', icon: CalendarCheck2 },
  { id: 'calendar', labelKey: 'landing.preview.tabs.calendar', icon: CalendarIcon },
  { id: 'sync', labelKey: 'landing.preview.tabs.sync', icon: Link2 },
];

const CALENDAR_DAYS = [
  14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25, 26, 27,
] as const;

export function LandingProductPreview() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<PreviewTab>('today');
  const weekdays = t('landing.preview.calendar.weekdays', { returnObjects: true }) as string[];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label={t('landing.preview.tabsAria')}
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {PREVIEW_TABS.map(({ id, labelKey, icon: Icon }) => {
          const isSelected = activeTab === id;
          return (
            <button
              key={id}
              id={`landing-preview-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`landing-preview-panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isSelected
                  ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                  : 'border-border-subtle bg-surface-card text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>

      {/* Marco estilo navegador moderno */}
      <div className="rounded-2xl border border-border-subtle bg-surface-card shadow-xl shadow-slate-950/5 dark:shadow-black/30 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-subtle/80 px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="rounded-md border border-border-subtle bg-surface-card px-3 py-0.5 text-[11px] font-mono text-text-muted">
            {t('landing.preview.windowUrl')}
          </div>
          <div className="w-10 hidden sm:block" aria-hidden="true" />
        </div>

        <div className="p-4 sm:p-6 bg-surface-canvas/70">
          {activeTab === 'today' && (
            <div
              id="landing-preview-panel-today"
              role="tabpanel"
              aria-labelledby="landing-preview-tab-today"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold tracking-tight">
                    {t('landing.preview.today.heading')}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {t('landing.preview.today.dateLabel')}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-card px-2.5 py-1 text-[11px] font-mono text-text-muted">
                  <Zap className="w-3 h-3 text-brand-text" />
                  <span>{t('landing.preview.today.quickCaptureHint')}</span>
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-status-overdue-border bg-status-overdue-bg p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-status-overdue">
                    <span>{t('landing.preview.today.kpis.overdue')}</span>
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-2xl font-bold text-status-overdue mt-1 tabular-nums">1</div>
                </div>
                <div className="rounded-xl border border-status-pending-border bg-status-pending-bg p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-status-pending">
                    <span>{t('landing.preview.today.kpis.today')}</span>
                    <CalendarCheck2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-2xl font-bold text-status-pending mt-1 tabular-nums">2</div>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-card p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-text-secondary">
                    <span>{t('landing.preview.today.kpis.pending')}</span>
                    <ListTodo className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-2xl font-bold text-text-primary mt-1 tabular-nums">6</div>
                </div>
                <div className="rounded-xl border border-status-done-border bg-status-done-bg p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-status-done">
                    <span className="truncate">{t('landing.preview.today.kpis.completedWeek')}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  </div>
                  <div className="text-2xl font-bold text-status-done mt-1 tabular-nums">4</div>
                </div>
              </div>

              <div className="rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 flex items-center gap-2 text-xs text-text-muted">
                <Zap className="w-3.5 h-3.5 text-brand-text shrink-0" />
                <span className="truncate">{t('landing.preview.today.quickCapturePlaceholder')}</span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-overdue-border bg-surface-card px-3.5 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--color-course-1)' }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {t('landing.preview.today.items.item1Title')}
                      </div>
                      <div className="text-xs text-text-muted">
                        {t('landing.preview.today.items.item1Course')} ·{' '}
                        {t('landing.preview.today.items.item1Meta')}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-status-overdue-border bg-status-overdue-bg px-2.5 py-0.5 text-[11px] font-semibold text-status-overdue">
                    {t('landing.preview.today.items.item1Status')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-card px-3.5 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--color-course-2)' }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {t('landing.preview.today.items.item2Title')}
                      </div>
                      <div className="text-xs text-text-muted">
                        {t('landing.preview.today.items.item2Course')} ·{' '}
                        {t('landing.preview.today.items.item2Meta')}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-status-pending-border bg-status-pending-bg px-2.5 py-0.5 text-[11px] font-semibold text-status-pending">
                    {t('landing.preview.today.items.item2Status')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-card px-3.5 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--color-course-3)' }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {t('landing.preview.today.items.item3Title')}
                      </div>
                      <div className="text-xs text-text-muted">
                        {t('landing.preview.today.items.item3Course')} ·{' '}
                        {t('landing.preview.today.items.item3Meta')}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary">
                    {t('landing.preview.today.items.item3Status')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'calendar' && (
            <div
              id="landing-preview-panel-calendar"
              role="tabpanel"
              aria-labelledby="landing-preview-tab-calendar"
              className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_240px] gap-4"
            >
              <div className="rounded-xl border border-border-subtle bg-surface-card p-3.5 space-y-3 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold">{t('landing.preview.calendar.heading')}</h3>
                  <div className="inline-flex rounded-lg bg-surface-subtle p-0.5 text-[11px] font-semibold">
                    <span className="rounded-md bg-surface-card px-2.5 py-1 text-text-primary shadow-2xs">
                      {t('landing.preview.calendar.modes.month')}
                    </span>
                    <span className="px-2.5 py-1 text-text-muted">
                      {t('landing.preview.calendar.modes.week')}
                    </span>
                    <span className="px-2.5 py-1 text-text-muted">
                      {t('landing.preview.calendar.modes.day')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 min-w-[420px]">
                  {Array.isArray(weekdays) &&
                    weekdays.map((day) => (
                      <div
                        key={day}
                        className="text-center text-[11px] font-semibold text-text-muted pb-1"
                      >
                        {day}
                      </div>
                    ))}
                  {CALENDAR_DAYS.map((day) => {
                    const isSelected = day === 17;
                    return (
                      <div
                        key={day}
                        className={`min-h-[68px] rounded-lg border p-1.5 text-[11px] space-y-1 ${
                          isSelected
                            ? 'border-brand-500 bg-brand-50/60'
                            : 'border-border-subtle bg-surface-canvas/60'
                        }`}
                      >
                        <div className="font-semibold tabular-nums text-text-secondary">{day}</div>
                        {day === 15 && (
                          <div
                            className="rounded px-1 py-0.5 text-[10px] font-semibold text-white truncate"
                            style={{ backgroundColor: 'var(--color-course-1)' }}
                          >
                            {t('landing.preview.calendar.events.calcExam')}
                          </div>
                        )}
                        {day === 17 && (
                          <div
                            className="rounded px-1 py-0.5 text-[10px] font-semibold text-white truncate"
                            style={{ backgroundColor: 'var(--color-course-3)' }}
                          >
                            {t('landing.preview.calendar.events.algoProject')}
                          </div>
                        )}
                        {day === 22 && (
                          <div
                            className="rounded px-1 py-0.5 text-[10px] font-semibold text-white truncate"
                            style={{ backgroundColor: 'var(--color-course-2)' }}
                          >
                            {t('landing.preview.calendar.events.physicsLab')}
                          </div>
                        )}
                        {day === 25 && (
                          <div
                            className="rounded px-1 py-0.5 text-[10px] font-semibold text-white truncate"
                            style={{ backgroundColor: 'var(--color-course-5)' }}
                          >
                            {t('landing.preview.calendar.events.seminarPaper')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-border-subtle bg-surface-card p-4 space-y-3">
                <div>
                  <div className="text-[11px] font-semibold text-brand-text">
                    {t('landing.preview.calendar.panelTitle')}
                  </div>
                  <div className="text-sm font-bold mt-0.5">
                    {t('landing.preview.calendar.panelDate')}
                  </div>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-subtle/60 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--color-course-3)' }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold">
                      {t('landing.preview.calendar.events.algoProject')}
                    </span>
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    {t('landing.preview.calendar.panelCourse')}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-text-muted">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{t('landing.preview.calendar.panelTime')}</span>
                  </div>
                  <span className="inline-block rounded-full border border-priority-high/30 bg-priority-high-bg px-2 py-0.5 text-[10px] font-semibold text-priority-high">
                    {t('landing.preview.calendar.panelType')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sync' && (
            <div
              id="landing-preview-panel-sync"
              role="tabpanel"
              aria-labelledby="landing-preview-tab-sync"
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="rounded-xl border border-border-subtle bg-surface-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-brand-text shrink-0" />
                    <h3 className="text-sm font-bold">{t('landing.preview.sync.icsTitle')}</h3>
                  </div>
                  <span className="rounded-full border border-status-done-border bg-status-done-bg px-2 py-0.5 text-[10px] font-semibold text-status-done">
                    {t('landing.preview.sync.icsStatus')}
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {t('landing.preview.sync.icsSubtitle')}
                </p>
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-text-muted">
                    {t('landing.preview.sync.icsUrlLabel')}
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-[11px] font-mono text-text-primary truncate">
                    {t('landing.preview.sync.icsUrlMask')}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-text-secondary">
                    <RefreshCw className="w-3 h-3" />
                    <span>{t('landing.preview.sync.icsRegenerate')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-status-overdue-border bg-status-overdue-bg px-2.5 py-1 text-[11px] font-semibold text-status-overdue">
                    <Trash2 className="w-3 h-3" />
                    <span>{t('landing.preview.sync.icsRevoke')}</span>
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/40 bg-surface-card p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-amber-900 dark:text-amber-200">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-bold">
                    {t('landing.preview.sync.offlineBannerTitle')}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-text-secondary tabular-nums">
                  <Clock className="w-3 h-3" />
                  <span>{t('landing.preview.sync.offlineTimestamp')}</span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {t('landing.preview.sync.offlineSubtitle')}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-status-done">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('landing.preview.sync.offlinePrivacyNote')}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
