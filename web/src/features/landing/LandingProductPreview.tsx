import { useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Link2,
  ListTodo,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

type PreviewTab = 'today' | 'calendar' | 'sync';
type CalendarEventDay = 15 | 17 | 22 | 25;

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

const EVENT_META: Record<
  CalendarEventDay,
  { colorVar: string; eventKey: string; isHighPriority: boolean }
> = {
  15: {
    colorVar: 'var(--color-course-1)',
    eventKey: 'landing.preview.calendar.events.calcExam',
    isHighPriority: true,
  },
  17: {
    colorVar: 'var(--color-course-3)',
    eventKey: 'landing.preview.calendar.events.algoProject',
    isHighPriority: true,
  },
  22: {
    colorVar: 'var(--color-course-2)',
    eventKey: 'landing.preview.calendar.events.physicsLab',
    isHighPriority: false,
  },
  25: {
    colorVar: 'var(--color-course-5)',
    eventKey: 'landing.preview.calendar.events.seminarPaper',
    isHighPriority: false,
  },
};

interface SampleActivity {
  id: 'item1' | 'item2' | 'item3';
  colorVar: string;
  statusTone: 'overdue' | 'today' | 'pending';
}

const SAMPLE_ACTIVITIES: readonly SampleActivity[] = [
  { id: 'item1', colorVar: 'var(--color-course-1)', statusTone: 'overdue' },
  { id: 'item2', colorVar: 'var(--color-course-2)', statusTone: 'today' },
  { id: 'item3', colorVar: 'var(--color-course-3)', statusTone: 'pending' },
];

function isEventDay(day: number): day is CalendarEventDay {
  return day === 15 || day === 17 || day === 22 || day === 25;
}

export function LandingProductPreview() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<PreviewTab>('today');
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedDay, setSelectedDay] = useState<CalendarEventDay>(17);
  const [simulateOffline, setSimulateOffline] = useState(true);

  const weekdays = t('landing.preview.calendar.weekdays', { returnObjects: true }) as string[];
  const connectedApps = t('landing.preview.sync.connectedApps', {
    returnObjects: true,
  }) as string[];

  const toggleSampleActivity = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const overdueCount = completedIds.includes('item1') ? 0 : 1;
  const todayCount = completedIds.includes('item2') ? 1 : 2;
  const pendingCount = Math.max(0, 6 - completedIds.length);
  const completedWeekCount = 4 + completedIds.length;
  const activeDayMeta = EVENT_META[selectedDay];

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
                  ? 'border-indigo-400 bg-brand-600 text-white shadow-lg shadow-brand-600/35'
                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>

      {/* Halo ambiental + marco interactivo estilo mini-app */}
      <div className="relative">
        <div
          className="semestr-preview-halo pointer-events-none absolute -inset-x-6 -inset-y-8"
          aria-hidden="true"
        />

        <div className="relative rounded-2xl border border-slate-700/90 bg-slate-900 shadow-2xl shadow-black/50 overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="rounded-md border border-slate-700 bg-slate-800 px-3 py-0.5 text-[11px] font-mono text-slate-300">
              {t('landing.preview.windowUrl')}
            </div>
            <div className="w-10 hidden sm:block" aria-hidden="true" />
          </div>

          <div className="flex min-h-[380px] bg-slate-100 dark:bg-surface-canvas/85 text-text-primary">
            {/* Mini sidebar */}
            <aside className="hidden md:flex w-44 shrink-0 flex-col border-r border-slate-200 dark:border-border-subtle bg-white dark:bg-surface-card/90 p-3 gap-4">
              <div className="flex items-center gap-2 px-1.5 pt-1">
                <span className="w-6 h-6 rounded-md bg-brand-600 text-white grid place-items-center font-bold text-[11px]">
                  S
                </span>
                <span className="font-bold text-sm tracking-tight">
                  {t('landing.preview.today.sidebarTitle')}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {PREVIEW_TABS.map(({ id, labelKey, icon: Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      tabIndex={-1}
                      onClick={() => setActiveTab(id)}
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-brand-50 text-brand-text'
                          : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t(labelKey)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-auto rounded-xl border border-slate-200 dark:border-border-subtle bg-slate-100 dark:bg-surface-subtle/60 p-2.5 space-y-1.5">
                <div className="h-1.5 w-16 rounded-full bg-brand-500/40" />
                <div className="h-1.5 w-24 rounded-full bg-slate-300 dark:bg-border-subtle" />
              </div>
            </aside>

            <div className="flex-1 min-w-0 p-4 sm:p-6">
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
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-500/25 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-text">
                      <Zap className="w-3 h-3" />
                      <span>{t('landing.preview.today.clickToToggleHint')}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-status-overdue-border bg-status-overdue-bg p-3">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-status-overdue">
                        <span>{t('landing.preview.today.kpis.overdue')}</span>
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                      <div
                        data-testid="preview-kpi-overdue"
                        className="text-2xl font-bold text-status-overdue mt-1 tabular-nums"
                      >
                        {overdueCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-status-pending-border bg-status-pending-bg p-3">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-status-pending">
                        <span>{t('landing.preview.today.kpis.today')}</span>
                        <CalendarCheck2 className="w-3.5 h-3.5" />
                      </div>
                      <div
                        data-testid="preview-kpi-today"
                        className="text-2xl font-bold text-status-pending mt-1 tabular-nums"
                      >
                        {todayCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/95 dark:border-border-subtle bg-white dark:bg-surface-card p-3 shadow-xs">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-text-secondary">
                        <span>{t('landing.preview.today.kpis.pending')}</span>
                        <ListTodo className="w-3.5 h-3.5" />
                      </div>
                      <div
                        data-testid="preview-kpi-pending"
                        className="text-2xl font-bold text-text-primary mt-1 tabular-nums"
                      >
                        {pendingCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-status-done-border bg-status-done-bg p-3">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-status-done">
                        <span className="truncate">
                          {t('landing.preview.today.kpis.completedWeek')}
                        </span>
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      <div
                        data-testid="preview-kpi-done"
                        className="text-2xl font-bold text-status-done mt-1 tabular-nums"
                      >
                        {completedWeekCount}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/95 dark:border-border-subtle bg-white dark:bg-surface-card px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2 text-xs text-text-muted">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Zap className="w-3.5 h-3.5 text-brand-text shrink-0" />
                      <span className="truncate">
                        {t('landing.preview.today.quickCapturePlaceholder')}
                      </span>
                    </span>
                    <span className="hidden sm:inline-flex rounded-md border border-border-subtle bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold shrink-0">
                      {t('landing.preview.today.quickCaptureHint')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {SAMPLE_ACTIVITIES.map(({ id, colorVar, statusTone }) => {
                      const isDone = completedIds.includes(id);
                      const title = t(`landing.preview.today.items.${id}Title`);
                      const course = t(`landing.preview.today.items.${id}Course`);
                      const meta = t(`landing.preview.today.items.${id}Meta`);
                      const statusLabel = isDone
                        ? t('landing.preview.today.items.doneStatus')
                        : t(`landing.preview.today.items.${id}Status`);

                      const borderClass = isDone
                        ? 'border-status-done-border/80 bg-status-done-bg/50'
                        : statusTone === 'overdue'
                          ? 'border-status-overdue-border bg-white dark:bg-surface-card shadow-xs hover:bg-status-overdue-bg/30'
                          : 'border-slate-200/95 bg-white shadow-xs hover:bg-slate-50 dark:border-border-subtle dark:bg-surface-card dark:hover:bg-surface-subtle/50';

                      const badgeClass = isDone
                        ? 'border-status-done-border bg-status-done-bg text-status-done'
                        : statusTone === 'overdue'
                          ? 'border-status-overdue-border bg-status-overdue-bg text-status-overdue'
                          : statusTone === 'today'
                            ? 'border-status-pending-border bg-status-pending-bg text-status-pending'
                            : 'border-border-subtle bg-surface-subtle text-text-secondary';

                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={isDone}
                          onClick={() => toggleSampleActivity(id)}
                          className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all cursor-pointer ${borderClass}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-full border grid place-items-center shrink-0 transition-colors ${
                                isDone
                                  ? 'border-status-done bg-status-done text-white'
                                  : 'border-border-subtle bg-surface-card'
                              }`}
                              aria-hidden="true"
                            >
                              {isDone && <Check className="w-3 h-3" />}
                            </span>
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: colorVar }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-semibold truncate ${
                                  isDone ? 'line-through text-text-muted' : 'text-text-primary'
                                }`}
                              >
                                {title}
                              </div>
                              <div className="text-xs text-text-muted truncate">
                                {course} · {meta}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                          >
                            {statusLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'calendar' && (
                <div
                  id="landing-preview-panel-calendar"
                  role="tabpanel"
                  aria-labelledby="landing-preview-tab-calendar"
                  className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_225px] gap-4 items-start"
                >
                  <div className="rounded-xl border border-slate-200/95 dark:border-border-subtle bg-white dark:bg-surface-card p-3.5 shadow-xs space-y-3 overflow-x-auto">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold">
                        {t('landing.preview.calendar.heading')}
                      </h3>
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

                    <div className="grid grid-cols-7 gap-1 min-w-[400px]">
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
                        if (!isEventDay(day)) {
                          return (
                            <div
                              key={day}
                              className="min-h-[72px] rounded-lg border border-slate-200/90 bg-slate-100/80 dark:border-border-subtle dark:bg-surface-canvas/50 p-1.5 text-[11px]"
                            >
                              <div className="font-semibold tabular-nums text-slate-500 dark:text-text-muted">
                                {day}
                              </div>
                            </div>
                          );
                        }

                        const meta = EVENT_META[day];
                        const isSelected = selectedDay === day;

                        return (
                          <button
                            key={day}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedDay(day)}
                            className={`min-h-[72px] rounded-lg border p-1.5 text-left text-[11px] space-y-1 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-brand-500 bg-brand-50/90 ring-1 ring-brand-500/35 shadow-xs'
                                : 'border-slate-300/80 bg-white shadow-2xs hover:border-brand-500/50 dark:border-border-subtle dark:bg-surface-card'
                            }`}
                          >
                            <div className="font-bold tabular-nums text-text-primary">{day}</div>
                            <div
                              className="rounded px-1 py-0.5 text-[10px] font-semibold text-white truncate"
                              style={{ backgroundColor: meta.colorVar }}
                            >
                              {t(meta.eventKey)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    data-testid="preview-calendar-detail"
                    className="rounded-xl border border-slate-200/95 dark:border-border-subtle bg-white dark:bg-surface-card p-4 shadow-xs space-y-3"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-brand-text">
                        {t('landing.preview.calendar.panelTitle')}
                      </div>
                      <div className="text-sm font-bold mt-0.5">
                        {t(`landing.preview.calendar.dayDetails.${selectedDay}.date`)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border-subtle bg-surface-subtle/60 p-3 space-y-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: activeDayMeta.colorVar }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-bold">
                          {t(`landing.preview.calendar.dayDetails.${selectedDay}.title`)}
                        </span>
                      </div>
                      <div className="text-[11px] text-text-secondary">
                        {t(`landing.preview.calendar.dayDetails.${selectedDay}.course`)}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-text-muted">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{t(`landing.preview.calendar.dayDetails.${selectedDay}.time`)}</span>
                      </div>
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          activeDayMeta.isHighPriority
                            ? 'border-priority-high/30 bg-priority-high-bg text-priority-high'
                            : 'border-border-subtle bg-surface-card text-text-secondary'
                        }`}
                      >
                        {t(`landing.preview.calendar.dayDetails.${selectedDay}.badge`)}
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
                  className="grid grid-cols-1 lg:grid-cols-2 gap-4"
                >
                  <div className="rounded-xl border border-slate-200/95 dark:border-border-subtle bg-white dark:bg-surface-card p-5 shadow-xs space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-text grid place-items-center shrink-0">
                          <Link2 className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-bold">{t('landing.preview.sync.icsTitle')}</h3>
                      </div>
                      <span className="rounded-full border border-status-done-border bg-status-done-bg px-2 py-0.5 text-[10px] font-semibold text-status-done shrink-0">
                        {t('landing.preview.sync.icsStatus')}
                      </span>
                    </div>

                    <p className="text-xs text-text-secondary leading-relaxed">
                      {t('landing.preview.sync.icsSubtitle')}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(connectedApps) &&
                        connectedApps.map((appName) => (
                          <span
                            key={appName}
                            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface-subtle/80 px-2.5 py-1 text-[11px] font-semibold text-text-primary"
                          >
                            <CalendarIcon className="w-3 h-3 text-brand-text shrink-0" />
                            <span>{appName}</span>
                          </span>
                        ))}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-text-muted">
                        {t('landing.preview.sync.icsUrlLabel')}
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-[11px] font-mono text-text-primary truncate">
                        {t('landing.preview.sync.icsUrlMask')}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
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

                  <div
                    className={`rounded-xl border bg-white dark:bg-surface-card p-5 shadow-xs space-y-4 transition-colors ${
                      simulateOffline ? 'border-amber-500/50' : 'border-status-done-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-pressed={simulateOffline}
                        onClick={() => setSimulateOffline((prev) => !prev)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                          simulateOffline
                            ? 'border-amber-500/50 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                            : 'border-border-subtle bg-surface-subtle text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            simulateOffline ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{t('landing.preview.sync.simulateOfflineLabel')}</span>
                      </button>
                    </div>

                    {simulateOffline ? (
                      <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-amber-900 dark:text-amber-200">
                        <WifiOff className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold">
                          {t('landing.preview.sync.offlineBannerTitle')}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg border border-status-done-border bg-status-done-bg px-3 py-2.5 text-status-done">
                        <Wifi className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold">
                          {t('landing.preview.sync.onlineBannerTitle')}
                        </span>
                      </div>
                    )}

                    <div className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-text-secondary tabular-nums">
                      <Clock className="w-3 h-3" />
                      <span>{t('landing.preview.sync.offlineTimestamp')}</span>
                    </div>

                    <p className="text-xs text-text-secondary leading-relaxed">
                      {simulateOffline
                        ? t('landing.preview.sync.offlineSubtitle')
                        : t('landing.preview.sync.onlineStatusNote')}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-status-done pt-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('landing.preview.sync.offlinePrivacyNote')}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
