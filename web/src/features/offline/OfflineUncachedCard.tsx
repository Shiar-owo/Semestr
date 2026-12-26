import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function OfflineUncachedCard() {
  const { t } = useTranslation();

  return (
    <div
      data-testid="offline-uncached-state"
      role="status"
      className="rounded-2xl bg-surface-card border border-amber-500/40 p-8 text-center space-y-3"
    >
      <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 grid place-items-center">
        <WifiOff className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-bold">{t('offline.uncachedTitle')}</h2>
        <p className="text-sm text-text-secondary max-w-md mx-auto">
          {t('offline.uncachedDescription')}
        </p>
      </div>
    </div>
  );
}
