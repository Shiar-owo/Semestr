import { Navigate, useLocation } from 'react-router';
import { useAuth } from '@/features/auth/AuthContext';
import { LandingPage } from '@/pages/LandingPage';
import { AppShell } from './AppShell';

export function RootLayout() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    if (location.pathname === '/') {
      return <LandingPage />;
    }
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <AppShell />;
}
