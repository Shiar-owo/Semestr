import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import './i18n';
import './index.css';
import { router } from './app/router';
import { AuthProvider } from './features/auth/AuthContext';
import { OnlineStatusProvider } from './features/offline/OnlineStatusContext';
import { PersistedQueryProvider } from './features/offline/PersistedQueryProvider';
import { ThemeProvider } from './features/theme/ThemeContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <OnlineStatusProvider>
        <AuthProvider>
          <PersistedQueryProvider>
            <RouterProvider router={router} />
          </PersistedQueryProvider>
        </AuthProvider>
      </OnlineStatusProvider>
    </ThemeProvider>
  </StrictMode>,
);
