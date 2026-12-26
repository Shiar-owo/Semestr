import { StrictMode } from 'react';
import * as Sentry from '@sentry/react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import './i18n';
import './index.css';
import { router } from './app/router';
import { AuthProvider } from './features/auth/AuthContext';
import { AppErrorBoundary } from './features/observability/AppErrorBoundary';
import { OnlineStatusProvider } from './features/offline/OnlineStatusContext';
import { PersistedQueryProvider } from './features/offline/PersistedQueryProvider';
import { ThemeProvider } from './features/theme/ThemeContext';
import { initUmamiAnalytics } from './lib/observability/analytics';
import { initWebSentry } from './lib/observability/sentry';

initWebSentry();
initUmamiAnalytics();

createRoot(document.getElementById('root')!, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    <AppErrorBoundary>
      <ThemeProvider>
        <OnlineStatusProvider>
          <AuthProvider>
            <PersistedQueryProvider>
              <RouterProvider router={router} />
            </PersistedQueryProvider>
          </AuthProvider>
        </OnlineStatusProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  </StrictMode>,
);
