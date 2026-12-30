import { useTranslation } from 'react-i18next';
import { CompletedActivitiesTab } from '@/features/completed/CompletedActivitiesTab';

export function CompletedActivitiesPage() {
  const { t } = useTranslation();

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('pages.completed.title')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('pages.completed.subtitle')}</p>
      </div>
      <CompletedActivitiesTab />
    </section>
  );
}
