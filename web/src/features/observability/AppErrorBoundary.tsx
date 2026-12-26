import type { ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function ErrorFallback() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-surface-canvas text-text-primary flex items-center justify-center p-4">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl bg-surface-card border border-border-subtle p-6 sm:p-8 shadow-sm text-center space-y-4"
      >
        <div className="mx-auto w-12 h-12 rounded-2xl bg-status-overdue-bg border border-status-overdue-border text-status-overdue grid place-items-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold tracking-tight">{t('errors.boundaryTitle')}</h1>
          <p className="text-sm text-text-secondary">{t('errors.boundarySubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>{t('errors.boundaryReload')}</span>
        </button>
      </div>
    </div>
  );
}

export function AppErrorBoundary({ children }: { children: ReactNode }) {
  return <Sentry.ErrorBoundary fallback={() => <ErrorFallback />}>{children}</Sentry.ErrorBoundary>;
}
