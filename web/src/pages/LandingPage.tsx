import {
  ArrowRight,
  Calendar,
  CheckSquare,
  EyeOff,
  Globe,
  Link2,
  Lock,
  ShieldCheck,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '@/features/auth/AuthContext';
import { LandingProductPreview } from '@/features/landing/LandingProductPreview';
import { ThemeToggleButton } from '@/features/theme/ThemeToggleButton';

const LANDING_LEVEL_KEYS = ['university', 'institute', 'masters', 'doctorate', 'continuing'] as const;

const FEATURES = [
  { key: 'today', icon: CheckSquare },
  { key: 'quickCapture', icon: Zap },
  { key: 'calendar', icon: Calendar },
  { key: 'ics', icon: Link2 },
  { key: 'offline', icon: WifiOff },
  { key: 'timezone', icon: Globe },
] as const;

const STEPS = ['one', 'two', 'three'] as const;

const PRIVACY_ITEMS = [
  { key: 'isolation', icon: ShieldCheck },
  { key: 'security', icon: Lock },
  { key: 'noTracking', icon: EyeOff },
] as const;

export function LandingPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-surface-canvas text-text-primary flex flex-col">
      {/* Navbar sticky glassmorphic */}
      <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-surface-canvas/85 backdrop-blur-md">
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
                  className="hidden sm:inline-flex items-center rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle px-3.5 py-2 text-xs sm:text-sm font-semibold text-text-primary transition-colors"
                >
                  {t('landing.nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors"
                >
                  {t('landing.nav.register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border-subtle/70">
          <div className="semestr-landing-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="semestr-landing-glow pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20 text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-50/90 px-3.5 py-1 text-xs font-semibold text-brand-text">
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
                    className="inline-flex items-center justify-center rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle text-text-primary px-6 py-3 text-sm font-semibold transition-colors"
                  >
                    {t('landing.hero.secondaryCta')}
                  </Link>
                </>
              )}
              <a
                href="#preview"
                className="inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-text-secondary hover:text-text-primary transition-colors"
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
                    className="rounded-full border border-border-subtle bg-surface-card/90 px-3 py-1 text-xs font-medium text-text-secondary"
                  >
                    {t(`landing.hero.levels.${level}`)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Vista previa interactiva */}
        <section id="preview" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-text">
              {t('landing.preview.eyebrow')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('landing.preview.title')}
            </h2>
            <p className="text-sm sm:text-base text-text-secondary">
              {t('landing.preview.subtitle')}
            </p>
          </div>

          <LandingProductPreview />
        </section>

        {/* Bento Grid de funciones del MVP */}
        <section
          id="features"
          className="border-y border-border-subtle/70 bg-surface-card/50"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURES.map(({ key, icon: Icon }) => (
                <article
                  key={key}
                  className="rounded-2xl border border-border-subtle bg-surface-card p-6 space-y-3 hover:border-brand-500/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-text grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold tracking-tight">
                    {t(`landing.features.items.${key}.title`)}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {t(`landing.features.items.${key}.description`)}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Cómo funciona en 3 pasos */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-text">
              {t('landing.steps.eyebrow')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('landing.steps.title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STEPS.map((step) => (
              <div
                key={step}
                className="rounded-2xl border border-border-subtle bg-surface-card p-6 space-y-2.5"
              >
                <span className="inline-block font-mono text-xs font-bold text-brand-text bg-brand-50 rounded-lg px-2.5 py-1">
                  {t(`landing.steps.items.${step}.number`)}
                </span>
                <h3 className="text-base font-bold tracking-tight">
                  {t(`landing.steps.items.${step}.title`)}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {t(`landing.steps.items.${step}.description`)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacidad y control */}
        <section
          id="privacy"
          className="border-t border-border-subtle/70 bg-surface-subtle/50"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-text">
                {t('landing.privacy.eyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {t('landing.privacy.title')}
              </h2>
              <p className="text-sm sm:text-base text-text-secondary">
                {t('landing.privacy.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PRIVACY_ITEMS.map(({ key, icon: Icon }) => (
                <article
                  key={key}
                  className="rounded-2xl border border-border-subtle bg-surface-card p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-status-done-bg border border-status-done-border text-status-done grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold tracking-tight">
                    {t(`landing.privacy.items.${key}.title`)}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {t(`landing.privacy.items.${key}.description`)}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CTA de cierre */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="rounded-3xl border border-brand-500/30 bg-brand-50/80 px-6 py-12 sm:px-12 sm:py-16 text-center space-y-5">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-2xl mx-auto">
              {t('landing.finalCta.title')}
            </h2>
            <p className="text-sm sm:text-base text-text-secondary max-w-xl mx-auto">
              {t('landing.finalCta.subtitle')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 text-sm font-semibold transition-colors"
                >
                  <span>{t('landing.finalCta.goToAppCta')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 text-sm font-semibold transition-colors"
                  >
                    <span>{t('landing.finalCta.primaryCta')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle text-text-primary px-6 py-3 text-sm font-semibold transition-colors"
                  >
                    {t('landing.finalCta.secondaryCta')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-surface-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-text-muted">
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
