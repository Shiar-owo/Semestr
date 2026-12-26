import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  apiClient,
  setAccessTokenProvider,
  setRefreshSessionHandler,
  setUnauthorizedHandler,
} from '@/lib/api/client';
import type { AuthSessionResponseDto, UserProfileDto } from '@/lib/api/schema';
import { clearUserQueryCache } from '@/lib/offline/queryCachePersistence';
import { queryClient } from '@/lib/queryClient';
import {
  clearStoredAuthSession,
  readStoredAuthSession,
  writeStoredAuthSession,
} from './authStorage';

interface AuthContextValue {
  session: AuthSessionResponseDto | null;
  user: UserProfileDto | null;
  isAuthenticated: boolean;
  setSession: (session: AuthSessionResponseDto) => void;
  updateUser: (user: UserProfileDto) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSessionResponseDto | null>(() =>
    readStoredAuthSession(),
  );
  const sessionRef = useRef<AuthSessionResponseDto | null>(session);

  const setSession = useCallback((nextSession: AuthSessionResponseDto) => {
    const previousUserId = sessionRef.current?.user?.id ?? null;
    if (previousUserId && previousUserId !== nextSession.user.id) {
      queryClient.clear();
      clearUserQueryCache(previousUserId);
    }
    sessionRef.current = nextSession;
    writeStoredAuthSession(nextSession);
    setSessionState(nextSession);
  }, []);

  const updateUser = useCallback(
    (nextUser: UserProfileDto) => {
      if (!sessionRef.current) {
        return;
      }
      setSession({
        ...sessionRef.current,
        user: nextUser,
      });
    },
    [setSession],
  );

  const clearSession = useCallback(() => {
    const previousUserId = sessionRef.current?.user?.id ?? null;
    sessionRef.current = null;
    clearStoredAuthSession();
    queryClient.clear();
    if (previousUserId) {
      clearUserQueryCache(previousUserId);
    }
    setSessionState(null);
  }, []);

  const logout = useCallback(async () => {
    const activeRefreshToken = sessionRef.current?.refreshToken;
    clearSession();
    if (!activeRefreshToken || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return;
    }
    try {
      await apiClient.POST('/auth/logout', {
        body: { refreshToken: activeRefreshToken },
      });
    } catch {
      // Local session is already cleared; ignore network failures during logout.
    }
  }, [clearSession]);

  useEffect(() => {
    setAccessTokenProvider(() => sessionRef.current?.accessToken ?? null);

    setRefreshSessionHandler(async () => {
      const currentRefreshToken = sessionRef.current?.refreshToken;
      if (!currentRefreshToken) {
        return null;
      }
      try {
        const { data, error } = await apiClient.POST('/auth/refresh', {
          body: { refreshToken: currentRefreshToken },
        });
        if (error || !data) {
          return null;
        }
        setSession(data);
        return data.accessToken;
      } catch {
        return null;
      }
    });

    setUnauthorizedHandler(() => {
      clearSession();
    });

    return () => {
      setAccessTokenProvider(() => null);
      setRefreshSessionHandler(null);
      setUnauthorizedHandler(null);
    };
  }, [clearSession, setSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.accessToken),
      setSession,
      updateUser,
      logout,
    }),
    [logout, session, setSession, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
