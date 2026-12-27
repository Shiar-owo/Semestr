import {
  Calendar,
  Clock,
  Link2,
  Plus,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const COURSE_COLORS = [
  'var(--color-course-1)',
  'var(--color-course-2)',
  'var(--color-course-3)',
  'var(--color-course-5)',
] as const;

export function LandingBentoGrid() {
  const { t } = useTranslation();
  const courses = t('landing.features.items.calendar.courses', { returnObjects: true }) as string[];
  const apps = t('landing.features.items.ics.apps', { returnObjects: true }) as string[];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 1. Hoy y progreso (7 cols) */}
      <article className="semestr-bento-card lg:col-span-7 rounded-2xl border border-slate-300/80 bg-white dark:border-border-subtle dark:bg-surface-card p-6 flex flex-col justify-between gap-6">
        <div className="rounded-xl border border-indigo-200/70 dark:border-border-subtle bg-gradient-to-br from-indigo-50 via-slate-100 to-emerald-50/80 dark:from-surface-canvas/90 dark:via-surface-canvas/85 dark:to-surface-canvas/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-overdue-border bg-status-overdue-bg px-2.5 py-1 text-[11px] font-semibold text-status-overdue shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-status-overdue" aria-hidden="true" />
              {t('landing.features.items.today.sampleOverdue')}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-pending-border bg-status-pending-bg px-2.5 py-1 text-[11px] font-semibold text-status-pending shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-status-pending" aria-hidden="true" />
              {t('landing.features.items.today.sampleToday')}
            </span>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-text-secondary">
                {t('landing.features.items.today.progressLabel')}
              </span>
              <span className="text-status-done tabular-nums">
                {t('landing.features.items.today.progressValue')}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/80 dark:bg-surface-subtle overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-status-done" />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-bold tracking-tight">
            {t('landing.features.items.today.title')}
          </h3>
          <p className="text-sm text-text-secondary">
            {t('landing.features.items.today.description')}
          </p>
        </div>
      </article>

      {/* 2. Captura rápida con tecla táctil (5 cols) */}
      <article className="semestr-bento-card lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 text-white p-6 flex flex-col justify-between gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 flex flex-col items-center justify-center gap-3">
          <div className="flex items-center gap-2.5">
            <kbd className="semestr-keycap-dark w-12 h-12 rounded-xl border border-slate-700 bg-slate-800 grid place-items-center font-mono text-lg font-bold text-white">
              N
            </kbd>
            <span className="text-xs font-semibold text-slate-300">
              {t('landing.features.items.quickCapture.keyHint')}
            </span>
          </div>

          <div className="w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-slate-200 truncate">
              <Zap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="truncate">
                {t('landing.features.items.quickCapture.sampleInput')}
              </span>
            </span>
            <span className="w-6 h-6 rounded-lg bg-brand-600 text-white grid place-items-center shrink-0">
              <Plus className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-bold tracking-tight text-white">
            {t('landing.features.items.quickCapture.title')}
          </h3>
          <p className="text-sm text-slate-300">
            {t('landing.features.items.quickCapture.description')}
          </p>
        </div>
      </article>

      {/* 3. Un color por curso (5 cols) */}
      <article className="semestr-bento-card lg:col-span-5 rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50 via-white to-violet-50/90 dark:border-indigo-900/60 dark:from-indigo-950/45 dark:via-surface-card dark:to-violet-950/35 p-6 flex flex-col justify-between gap-6">
        <div className="rounded-xl border border-indigo-200/80 bg-indigo-100/60 dark:border-indigo-900/50 dark:bg-indigo-950/40 p-4 flex flex-wrap items-center justify-center gap-2 min-h-[112px]">
          {Array.isArray(courses) &&
            courses.map((name, idx) => (
              <span
                key={name}
                className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white dark:border-border-subtle dark:bg-surface-subtle/80 px-3 py-1.5 text-xs font-semibold text-text-primary shadow-xs"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: COURSE_COLORS[idx % COURSE_COLORS.length] }}
                  aria-hidden="true"
                />
                <span>{name}</span>
              </span>
            ))}
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-bold tracking-tight">
            {t('landing.features.items.calendar.title')}
          </h3>
          <p className="text-sm text-text-secondary">
            {t('landing.features.items.calendar.description')}
          </p>
        </div>
      </article>

      {/* 4. Hub de calendarios (7 cols) */}
      <article className="semestr-bento-card lg:col-span-7 rounded-2xl border border-slate-300/80 bg-white dark:border-border-subtle dark:bg-surface-card p-6 flex flex-col justify-between gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900 text-white p-4 flex flex-col items-center justify-center gap-3 min-h-[112px]">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <span className="w-10 h-10 rounded-xl bg-brand-600 text-white grid place-items-center font-bold text-sm shadow-lg shadow-brand-600/40 shrink-0">
              S
            </span>
            <span
              className="hidden sm:block w-8 border-t-2 border-dashed border-indigo-400/60"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.isArray(apps) &&
                apps.map((appName) => (
                  <span
                    key={appName}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 shadow-xs"
                  >
                    <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>{appName}</span>
                  </span>
                ))}
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <Link2 className="w-3 h-3" />
            <span>{t('landing.features.items.ics.badge')}</span>
          </span>
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-bold tracking-tight">
            {t('landing.features.items.ics.title')}
          </h3>
          <p className="text-sm text-text-secondary">
            {t('landing.features.items.ics.description')}
          </p>
        </div>
      </article>

      {/* 5. Sin internet (6 cols) */}
      <article className="semestr-bento-card lg:col-span-6 rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50/95 via-white to-orange-50/70 dark:border-amber-900/55 dark:from-amber-950/35 dark:via-surface-card dark:to-surface-card p-6 flex flex-col justify-between gap-6">
        <div className="rounded-xl border border-amber-200/90 bg-amber-100/55 dark:border-amber-900/45 dark:bg-amber-950/25 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-amber-900 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>{t('landing.features.items.offline.banner')}</span>
            </span>
            <span className="text-[11px] font-semibold tabular-nums">
              {t('landing.features.items.offline.timestamp')}
            </span>
          </div>
          <div className="space-y-1.5 pt-1" aria-hidden="true">
            <div className="h-2.5 w-3/4 rounded-full bg-amber-900/15 dark:bg-surface-subtle" />
            <div className="h-2.5 w-1/2 rounded-full bg-amber-900/15 dark:bg-surface-subtle" />
          </div>
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-bold tracking-tight">
            {t('landing.features.items.offline.title')}
          </h3>
          <p className="text-sm text-text-secondary">
            {t('landing.features.items.offline.description')}
          </p>
        </div>
      </article>

      {/* 6. Siempre en tu hora local (6 cols) */}
      <article className="semestr-bento-card lg:col-span-6 rounded-2xl border border-indigo-900/80 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 text-white p-6 flex flex-col justify-between gap-6">
        <div className="rounded-xl border border-indigo-500/25 bg-slate-950/60 p-4 flex items-center justify-between gap-4">
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-2">
            <div className="font-mono text-3xl font-extrabold tracking-tight tabular-nums text-white leading-tight">
              {t('landing.features.items.timezone.sampleTime')}
            </div>
            <div className="text-xs font-medium text-indigo-200">
              {t('landing.features.items.timezone.sampleDate')}
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-200 shrink-0 shadow-sm shadow-indigo-500/20">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('landing.features.items.timezone.badge')}</span>
          </span>
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-bold tracking-tight text-white">
            {t('landing.features.items.timezone.title')}
          </h3>
          <p className="text-sm text-slate-300">
            {t('landing.features.items.timezone.description')}
          </p>
        </div>
      </article>
    </div>
  );
}
