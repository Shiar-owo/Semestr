import { useTranslation } from 'react-i18next';

export function CoursesPage() {
  const { t } = useTranslation();

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('pages.courses.title')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('pages.courses.subtitle')}</p>
      </div>

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-muted">
        {t('vocabulary.DEFAULT.course')}
      </div>
    </section>
  );
}
