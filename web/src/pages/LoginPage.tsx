import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { FormLabel, RequiredFieldsNote } from '@/components/FormLabel';
import { useAuth } from '@/features/auth/AuthContext';
import { loginSchema, type LoginFormValues } from '@/features/auth/loginSchema';
import { ThemeToggleButton } from '@/features/theme/ThemeToggleButton';
import { apiClient, parseApiError } from '@/lib/api/client';
import { trackEvent } from '@/lib/observability/analytics';

interface LocationState {
  from?: {
    pathname?: string;
  };
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function parsePositiveSeconds(headerValue: string | null): number {
  if (!headerValue) {
    return 0;
  }
  const parsed = Number.parseInt(headerValue.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function LoginPage() {
  const { t } = useTranslation();
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showLastAttemptWarning, setShowLastAttemptWarning] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  const destination = (location.state as LocationState | null)?.from?.pathname || '/';
  const isLocked = lockoutSeconds > 0;
  const formattedLockout = formatCountdown(lockoutSeconds);

  useEffect(() => {
    if (lockoutSeconds <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    if (isLocked) {
      return;
    }
    setSubmitError(null);
    setShowLastAttemptWarning(false);

    try {
      const { data, error, response } = await apiClient.POST('/auth/login', {
        body: {
          email: values.email.trim(),
          password: values.password,
        },
      });

      if (error || !data) {
        const retryAfter = parsePositiveSeconds(response.headers.get('Retry-After'));
        const remaining = response.headers.get('X-RateLimit-Remaining');

        if (response.status === 429 || retryAfter > 0) {
          setLockoutSeconds(retryAfter > 0 ? retryAfter : 60);
          setSubmitError(
            parseApiError(
              error,
              t('auth.login.lockoutCountdown', { time: formatCountdown(retryAfter || 60) }),
            ),
          );
          return;
        }

        if (response.status === 401 && remaining === '1') {
          setShowLastAttemptWarning(true);
        }

        setSubmitError(parseApiError(error, t('errors.generic')));
        return;
      }

      setSession(data);
      trackEvent('auth_login_completed');
      navigate(destination, { replace: true });
    } catch {
      setSubmitError(t('errors.network'));
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors px-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('auth.backToHome')}</span>
        </Link>
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 sm:p-8 shadow-sm">
        <div className="flex items-start justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white grid place-items-center font-bold shrink-0">
              S
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">{t('auth.login.title')}</h1>
              <p className="text-xs text-text-secondary mt-0.5">{t('auth.login.subtitle')}</p>
            </div>
          </div>
          <ThemeToggleButton className="shrink-0" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <RequiredFieldsNote />
          {isLocked ? (
            <div
              role="alert"
              className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
            >
              {t('auth.login.lockoutCountdown', { time: formattedLockout })}
            </div>
          ) : (
            submitError && (
              <div
                role="alert"
                className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
              >
                {submitError}
              </div>
            )
          )}

          {showLastAttemptWarning && !isLocked && (
            <div
              role="status"
              className="rounded-xl bg-priority-high-bg border border-priority-high/30 px-3.5 py-2.5 text-xs font-medium text-priority-high"
            >
              {t('auth.login.lastAttemptWarning')}
            </div>
          )}

          <div>
            <FormLabel htmlFor="login-email" required>
              {t('auth.login.emailLabel')}
            </FormLabel>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder={t('auth.login.emailPlaceholder')}
              aria-invalid={Boolean(errors.email)}
              className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              {...register('email')}
            />
            {errors.email && (
              <p role="alert" className="mt-1 text-xs text-status-overdue">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <FormLabel htmlFor="login-password" required>
              {t('auth.login.passwordLabel')}
            </FormLabel>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder={t('auth.login.passwordPlaceholder')}
              aria-invalid={Boolean(errors.password)}
              className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              {...register('password')}
            />
            {errors.password && (
              <p role="alert" className="mt-1 text-xs text-status-overdue">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isLocked}
            className="w-full rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {isLocked
              ? t('auth.login.submitBlocked', { time: formattedLockout })
              : isSubmitting
                ? t('auth.login.submitting')
                : t('auth.login.submit')}
          </button>

          <p className="text-center text-xs text-text-secondary pt-2">
            {t('auth.login.noAccount')}{' '}
            <Link to="/register" className="font-semibold text-brand-text hover:text-brand-text-hover">
              {t('auth.login.goToRegister')}
            </Link>
          </p>
        </form>
        </div>
      </div>
    </div>
  );
}
