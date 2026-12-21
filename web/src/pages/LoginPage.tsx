import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/features/auth/AuthContext';
import { loginSchema, type LoginFormValues } from '@/features/auth/loginSchema';
import { apiClient, parseApiError } from '@/lib/api/client';

interface LocationState {
  from?: {
    pathname?: string;
  };
}

export function LoginPage() {
  const { t } = useTranslation();
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const destination = (location.state as LocationState | null)?.from?.pathname || '/';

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
    setSubmitError(null);
    try {
      const { data, error } = await apiClient.POST('/auth/login', {
        body: {
          email: values.email.trim(),
          password: values.password,
        },
      });

      if (error || !data) {
        setSubmitError(parseApiError(error, t('errors.generic')));
        return;
      }

      setSession(data);
      navigate(destination, { replace: true });
    } catch {
      setSubmitError(t('errors.network'));
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-surface-card border border-border-subtle p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white grid place-items-center font-bold">
            S
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{t('auth.login.title')}</h1>
            <p className="text-xs text-text-secondary mt-0.5">{t('auth.login.subtitle')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
            >
              {submitError}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium mb-1">
              {t('auth.login.emailLabel')}
            </label>
            <input
              id="login-email"
              type="email"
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
            <label htmlFor="login-password" className="block text-sm font-medium mb-1">
              {t('auth.login.passwordLabel')}
            </label>
            <input
              id="login-password"
              type="password"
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
            disabled={isSubmitting}
            className="w-full rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
          </button>

          <p className="text-center text-xs text-text-secondary pt-2">
            {t('auth.login.noAccount')}{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              {t('auth.login.goToRegister')}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
