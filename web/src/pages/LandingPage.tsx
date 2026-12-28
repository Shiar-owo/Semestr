import {
  ArrowRight,
  Check,
  EyeOff,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '@/features/auth/AuthContext';
import { LandingBentoGrid } from '@/features/landing/LandingBentoGrid';
import { LandingProductPreview } from '@/features/landing/LandingProductPreview';
import { ThemeToggleButton } from '@/features/theme/ThemeToggleButton';

const LANDING_LEVEL_KEYS = ['university', 'institute', 'masters', 'doctorate', 'continuing'] as const;

const STEPS = ['one', 'two', 'three'] as const;

const PRIVACY_ITEMS = [
  { key: 'isolation', icon: ShieldCheck },
  { key: 'security', icon: Lock },
  { key: 'noTracking', icon: EyeOff },
] as const;

export function LandingPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const privacyBadges = t('landing.privacy.badges', { returnObjects: true }) as string[];

  return (
    <div className="min-h-screen bg-white dark:bg-surface-canvas text-text-primary flex flex-col">
      {/* Navbar sticky glassmorphic */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-border-subtle/80 bg-white/85 dark:bg-surface-canvas/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-brand-600 text-white grid place-items-center font-bold text-sm">
              S
            </span>
            <span className="font-bold text-base tracking-tight">{t('app.name')}</span>
          </Link>

          <nav
            aria-label={t('landing.nav.navAria')}
            className="hidden md:flex items-center gap-6 text-sm font-medium text-text-secondary"
          >
            <a href="#preview" className="hover:text-text-primary transition-colors">
              {t('landing.nav.preview')}
            </a>
            <a href="#features" className="hover:text-text-primary transition-colors">
              {t('landing.nav.features')}
            </a>
            <a href="#privacy" className="hover:text-text-primary transition-colors">
              {t('landing.nav.privacy')}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggleButton />
            {isAuthenticated ? (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors"
              >
                <span>{t('landing.nav.goToApp')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center rounded-xl border border-slate-300 dark:border-border-subtle bg-white dark:bg-surface-card hover:bg-slate-50 dark:hover:bg-surface-subtle px-3.5 py-2 text-xs sm:text-sm font-semibold text-text-primary shadow-2xs transition-colors"
                >
                  {t('landing.nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                >
                  {t('landing.nav.register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Sección 1: Hero */}
        <section className="semestr-hero-wash relative overflow-hidden border-b border-slate-200/90 dark:border-border-subtle/70">
          <div className="semestr-landing-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="semestr-landing-glow pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20 text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/35 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-text shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" aria-hidden="true" />
              <span>{t('landing.hero.badge')}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-text-primary max-w-4xl mx-auto">
              {t('landing.hero.titleStart')}{' '}
              <span className="text-brand-text">{t('landing.hero.titleAccent')}</span>
            </h1>

            <p className="text-base sm:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
              {t('landing.hero.subtitle')}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link
                  to="/"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>{t('landing.hero.goToAppCta')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 text-sm font-semibold shadow-sm transition-colors"
                  >
                    <span>{t('landing.hero.primaryCta')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-border-subtle bg-white dark:bg-surface-card hover:bg-slate-50 dark:hover:bg-surface-subtle text-text-primary px-6 py-3 text-sm font-semibold shadow-2xs transition-colors"
                  >
                    {t('landing.hero.secondaryCta')}
                  </Link>
                </>
              )}
              <a
                href="#preview"
                className="inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:text-slate-950 dark:text-text-secondary dark:hover:text-text-primary transition-colors"
              >
                {t('landing.hero.exploreCta')}
              </a>
            </div>

            <div className="pt-6 space-y-2.5">
              <p className="text-xs font-medium text-text-muted">{t('landing.hero.levelsLabel')}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {LANDING_LEVEL_KEYS.map((level) => (
                  <span
                    key={level}
                    className="rounded-full border border-indigo-200/80 bg-indigo-50/80 text-indigo-950 shadow-2xs dark:border-border-subtle dark:bg-surface-card/90 px-3 py-1 text-xs font-medium dark:text-text-secondary"
                  >
                    {t(`landing.hero.levels.${level}`)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Sección 2: Vista previa interactiva */}
        <section
          id="preview"
          className="semestr-showcase-surface text-white border-b border-slate-800"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">
                {t('landing.preview.eyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {t('landing.preview.title')}
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                {t('landing.preview.subtitle')}
              </p>
            </div>

            <LandingProductPreview />
          </div>
        </section>

        {/* Sección 3: Bento Grid visual asimétrico */}
        <section
          id="features"
          className="bg-slate-100 dark:bg-surface-canvas border-b border-slate-200 dark:border-border-subtle/70"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-text">
                {t('landing.features.eyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {t('landing.features.title')}
              </h2>
              <p className="text-sm sm:text-base text-text-secondary">
                {t('landing.features.subtitle')}
              </p>
            </div>

            <LandingBentoGrid />
          </div>
        </section>

        {/* Sección 4: Línea de tiempo conectada en 3 pasos */}
        <section className="bg-indigo-50/75 dark:bg-surface-card/45 border-b border-indigo-200/70 dark:border-border-subtle/70">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-12">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-text">
                {t('landing.steps.eyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {t('landing.steps.title')}
              </h2>
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
              <div
                className="hidden md:block pointer-events-none absolute top-7 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-brand-500/45 via-brand-500 to-status-done/80"
                aria-hidden="true"
              />
              {STEPS.map((step) => (
                <div
                  key={step}
                  className="relative flex flex-col items-center text-center space-y-3"
                >
                  <div className="w-14 h-14 rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-600/25 ring-4 ring-white dark:ring-brand-500/20 grid place-items-center font-mono text-sm font-extrabold">
                    {t(`landing.steps.items.${step}.number`)}
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <h3 className="text-base font-bold tracking-tight">
                      {t(`landing.steps.items.${step}.title`)}
                    </h3>
                    <p className="text-sm text-text-secondary">
                      {t(`landing.steps.items.${step}.description`)}
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-white text-indigo-950 shadow-2xs dark:border-border-subtle dark:bg-surface-subtle dark:text-text-secondary px-3 py-1 text-[11px] font-semibold">
                    {t(`landing.steps.items.${step}.chip`)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sección 5: Panel dividido de privacidad y control + CTA de cierre */}
        <section id="privacy" className="bg-slate-100 dark:bg-surface-canvas">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-20 pb-12 sm:pb-14">
            <div className="rounded-3xl border border-slate-300/80 dark:border-border-subtle bg-white dark:bg-surface-card overflow-hidden grid grid-cols-1 lg:grid-cols-[0.95fr_1.15fr] shadow-lg shadow-slate-900/6 dark:shadow-none">
              <div className="relative bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between gap-6">
                <div
                  className="semestr-privacy-glow pointer-events-none absolute inset-0"
                  aria-hidden="true"
                />
                <div className="relative space-y-4">
                  <div className="w-12 h-12 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 grid place-items-center">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">
                    {t('landing.privacy.eyebrow')}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    {t('landing.privacy.title')}
                  </h2>
                  <p className="text-sm text-slate-300 max-w-sm">
                    {t('landing.privacy.subtitle')}
                  </p>
                </div>

                <div className="relative flex flex-wrap gap-2">
                  {Array.isArray(privacyBadges) &&
                    privacyBadges.map((badge) => (
                      <span
                        key={badge}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{badge}</span>
                      </span>
                    ))}
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-border-subtle bg-white dark:bg-surface-card">
                {PRIVACY_ITEMS.map(({ key, icon: Icon }) => (
                  <div key={key} className="p-6 sm:px-8 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-500/20 text-brand-text grid place-items-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-base font-bold tracking-tight">
                        {t(`landing.privacy.items.${key}.title`)}
                      </h3>
                      <p className="text-sm text-text-secondary">
                        {t(`landing.privacy.items.${key}.description`)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CTA de cierre de alto contraste */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
            <div className="semestr-cta-surface relative overflow-hidden rounded-3xl border border-slate-800 px-6 py-12 sm:px-12 sm:py-14 text-center shadow-xl shadow-slate-900/15">
              <div className="relative space-y-4">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-2xl mx-auto text-white">
                  {t('landing.finalCta.title')}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
                  {t('landing.finalCta.subtitle')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {isAuthenticated ? (
                    <Link
                      to="/"
                      className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 px-6 py-3 text-sm font-semibold shadow-md transition-colors"
                    >
                      <span>{t('landing.finalCta.goToAppCta')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 px-6 py-3 text-sm font-semibold shadow-md transition-colors"
                      >
                        <span>{t('landing.finalCta.primaryCta')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        to="/login"
                        className="inline-flex items-center rounded-xl border border-white/25 bg-white/10 hover:bg-white/15 text-white px-6 py-3 text-sm font-semibold transition-colors"
                      >
                        {t('landing.finalCta.secondaryCta')}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 text-slate-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-md bg-brand-600 text-white grid place-items-center font-bold text-[11px]">
              S
            </span>
            <span>{t('landing.footer.tagline')}</span>
          </div>
          <div>{t('landing.footer.rights')}</div>
        </div>
      </footer>
    </div>
  );
}
