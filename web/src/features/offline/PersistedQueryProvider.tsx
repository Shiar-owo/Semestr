import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useAuth } from '@/features/auth/AuthContext';
import {
  CACHE_BUSTER,
  createUserQueryPersister,
  getMaxCachedTimestamp,
  readLastSyncedAt,
  writeLastSyncedAt,
} from '@/lib/offline/queryCachePersistence';
import { OFFLINE_CACHE_MAX_AGE_MS, queryClient } from '@/lib/queryClient';

interface OfflineSyncState {
  userId: string | null;
  value: number | null;
}

const OfflineSyncContext = createContext<number | null>(null);

export function PersistedQueryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [lastSynced, setLastSynced] = useState<OfflineSyncState>(() => ({
    userId,
    value: userId ? readLastSyncedAt(userId) : null,
  }));

  useEffect(() => {
    if (!userId) {
      return;
    }

    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') {
        return;
      }
      const updatedAt = event.query.state.dataUpdatedAt;
      if (updatedAt <= 0) {
        return;
      }
      setLastSynced((prev) => {
        const baseline = prev.userId === userId ? (prev.value ?? 0) : (readLastSyncedAt(userId) ?? 0);
        const next = Math.max(baseline, updatedAt);
        writeLastSyncedAt(userId, next);
        return { userId, value: next };
      });
    });

    return unsubscribe;
  }, [userId]);

  const persister = useMemo(
    () => (userId ? createUserQueryPersister(userId) : null),
    [userId],
  );

  const effectiveLastSyncedAt = useMemo(() => {
    if (!userId) {
      return null;
    }
    if (lastSynced.userId === userId) {
      return lastSynced.value;
    }
    return readLastSyncedAt(userId);
  }, [lastSynced, userId]);

  if (!userId || !persister) {
    return (
      <QueryClientProvider client={queryClient}>
        <OfflineSyncContext.Provider value={null}>{children}</OfflineSyncContext.Provider>
      </QueryClientProvider>
    );
  }

  return (
    <PersistQueryClientProvider
      key={userId}
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: OFFLINE_CACHE_MAX_AGE_MS,
        buster: CACHE_BUSTER,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.state.status === 'success' && query.state.data !== undefined,
        },
      }}
      onSuccess={() => {
        const maxCached = getMaxCachedTimestamp(queryClient);
        if (maxCached) {
          setLastSynced((prev) => {
            const baseline =
              prev.userId === userId ? (prev.value ?? 0) : (readLastSyncedAt(userId) ?? 0);
            const next = Math.max(baseline, maxCached);
            writeLastSyncedAt(userId, next);
            return { userId, value: next };
          });
        }
      }}
    >
      <OfflineSyncContext.Provider value={effectiveLastSyncedAt}>
        {children}
      </OfflineSyncContext.Provider>
    </PersistQueryClientProvider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLastSyncedAt(): number | null {
  return useContext(OfflineSyncContext);
}
