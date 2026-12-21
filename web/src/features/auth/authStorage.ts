import type { AuthSessionResponseDto } from '@/lib/api/schema';

const AUTH_SESSION_STORAGE_KEY = 'semestr.auth.session';

export function readStoredAuthSession(): AuthSessionResponseDto | null {
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AuthSessionResponseDto>;
    if (
      typeof parsed.accessToken === 'string' &&
      typeof parsed.refreshToken === 'string' &&
      parsed.user &&
      typeof parsed.user.id === 'string'
    ) {
      return parsed as AuthSessionResponseDto;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeStoredAuthSession(session: AuthSessionResponseDto): void {
  try {
    window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

export function clearStoredAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
