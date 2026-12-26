import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { Persister } from '@tanstack/query-persist-client-core';
import type { QueryClient } from '@tanstack/react-query';
import { readStoredAuthSession } from '@/features/auth/authStorage';

export const QUERY_CACHE_PREFIX = 'semestr.queryCache.v1.';
export const LAST_SYNCED_PREFIX = 'semestr.lastSyncedAt.v1.';
export const CACHE_BUSTER = 'v1';

export function getUserQueryCacheKey(userId: string): string {
  return `${QUERY_CACHE_PREFIX}${userId}`;
}

export function getUserLastSyncedKey(userId: string): string {
  return `${LAST_SYNCED_PREFIX}${userId}`;
}

export function readLastSyncedAt(userId: string): number | null {
  try {
    const raw = window.localStorage.getItem(getUserLastSyncedKey(userId));
    if (!raw) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLastSyncedAt(userId: string, timestampMs: number): void {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) {
    return;
  }
  try {
    if (readStoredAuthSession()?.user?.id !== userId) {
      return;
    }
    window.localStorage.setItem(getUserLastSyncedKey(userId), String(timestampMs));
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

export function clearUserQueryCache(userId: string): void {
  try {
    window.localStorage.removeItem(getUserQueryCacheKey(userId));
    window.localStorage.removeItem(getUserLastSyncedKey(userId));
  } catch {
    // Ignore storage errors.
  }
}

export function createUserQueryPersister(userId: string): Persister {
  const safeStorage =
    typeof window === 'undefined'
      ? undefined
      : {
          getItem: (key: string): string | null => {
            try {
              return window.localStorage.getItem(key);
            } catch {
              return null;
            }
          },
          setItem: (key: string, value: string): void => {
            try {
              // Evita re-escribir caché tras logout o cambio de usuario (RNF-04).
              if (readStoredAuthSession()?.user?.id !== userId) {
                return;
              }
              window.localStorage.setItem(key, value);
            } catch {
              // Ignore storage quota / private mode errors.
            }
          },
          removeItem: (key: string): void => {
            try {
              window.localStorage.removeItem(key);
            } catch {
              // Ignore storage errors.
            }
          },
        };

  return createSyncStoragePersister({
    storage: safeStorage,
    key: getUserQueryCacheKey(userId),
    throttleTime: 100,
  });
}

export function getMaxCachedTimestamp(client: QueryClient): number | null {
  let maxTimestamp = 0;
  for (const query of client.getQueryCache().getAll()) {
    if (query.state.dataUpdatedAt > maxTimestamp) {
      maxTimestamp = query.state.dataUpdatedAt;
    }
  }
  return maxTimestamp > 0 ? maxTimestamp : null;
}
