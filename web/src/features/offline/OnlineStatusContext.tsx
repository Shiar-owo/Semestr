import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onlineManager } from '@tanstack/react-query';

interface OnlineStatusContextValue {
  isOnline: boolean;
}

const DEFAULT_ONLINE_STATUS: OnlineStatusContextValue = {
  isOnline: true,
};

const OnlineStatusContext = createContext<OnlineStatusContextValue>(DEFAULT_ONLINE_STATUS);

function readNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }
  return navigator.onLine !== false;
}

export function OnlineStatusProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() => readNavigatorOnline());

  useEffect(() => {
    const syncStatus = () => {
      const nextOnline = readNavigatorOnline();
      onlineManager.setOnline(nextOnline);
      setIsOnline(nextOnline);
    };

    syncStatus();

    const handleOnline = () => {
      onlineManager.setOnline(true);
      setIsOnline(true);
    };
    const handleOffline = () => {
      onlineManager.setOnline(false);
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const value = useMemo<OnlineStatusContextValue>(() => ({ isOnline }), [isOnline]);

  return <OnlineStatusContext.Provider value={value}>{children}</OnlineStatusContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOnlineStatus(): OnlineStatusContextValue {
  return useContext(OnlineStatusContext);
}
