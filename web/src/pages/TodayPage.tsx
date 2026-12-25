import { useTranslation } from 'react-i18next';
import { QuickCaptureBar } from '@/features/activities/QuickCaptureBar';

export function TodayPage() {
  const { t } = useTranslation();

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('pages.today.title')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('pages.today.subtitle')}</p>
      </div>

      <QuickCaptureBar />

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-center text-sm text-text-muted">
        {t('pages.today.empty')}
      </div>
    </section>
  );
}
