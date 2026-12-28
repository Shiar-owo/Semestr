import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FormLabel, RequiredFieldsNote } from '@/components/FormLabel';
import { registerSchema, type RegisterFormValues } from '@/features/auth/registerSchema';
import { ThemeToggleButton } from '@/features/theme/ThemeToggleButton';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { RegisterResponseDto } from '@/lib/api/schema';
import { trackEvent } from '@/lib/observability/analytics';

export function RegisterPage() {
  const { t } = useTranslation();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdAccount, setCreatedAccount] = useState<RegisterResponseDto | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      termsAccepted: false,
      minimumAgeConfirmed: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      const { data, error } = await apiClient.POST('/auth/register', {
        body: {
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          termsAccepted: values.termsAccepted,
          minimumAgeConfirmed: values.minimumAgeConfirmed,
        },
      });

      if (error || !data) {
        setSubmitError(parseApiError(error, t('errors.generic')));
        return;
      }

      setCreatedAccount(data);
      trackEvent('auth_register_completed');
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
              <h1 className="text-xl font-bold tracking-tight">{t('auth.register.title')}</h1>
              <p className="text-xs text-text-secondary mt-0.5">{t('auth.register.subtitle')}</p>
            </div>
          </div>
          <ThemeToggleButton className="shrink-0" />
        </div>

        {createdAccount ? (
          <div className="rounded-xl bg-status-done-bg border border-status-done-border p-4 space-y-3">
            <div className="flex items-center gap-2 text-status-done font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{t('auth.register.successTitle')}</span>
            </div>
            <p className="text-sm text-text-secondary">
              {t('auth.register.successMessage', {
                email: createdAccount.email,
                timezone: createdAccount.timezone,
              })}
            </p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center w-full rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              {t('auth.register.goToLogin')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <RequiredFieldsNote />
            {submitError && (
              <div
                role="alert"
                className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
              >
                {submitError}
              </div>
            )}

            <div>
              <FormLabel htmlFor="register-name" required>
                {t('auth.register.nameLabel')}
              </FormLabel>
              <input
                id="register-name"
                type="text"
                required
                autoComplete="name"
                placeholder={t('auth.register.namePlaceholder')}
                aria-invalid={Boolean(errors.name)}
                className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                {...register('name')}
              />
              {errors.name && (
                <p role="alert" className="mt-1 text-xs text-status-overdue">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <FormLabel htmlFor="register-email" required>
                {t('auth.register.emailLabel')}
              </FormLabel>
              <input
                id="register-email"
                type="email"
                required
                autoComplete="email"
                placeholder={t('auth.register.emailPlaceholder')}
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
              <FormLabel htmlFor="register-password" required>
                {t('auth.register.passwordLabel')}
              </FormLabel>
              <input
                id="register-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder={t('auth.register.passwordPlaceholder')}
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

            <div>
              <FormLabel htmlFor="register-confirm-password" required>
                {t('auth.register.confirmPasswordLabel')}
              </FormLabel>
              <input
                id="register-confirm-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder={t('auth.register.confirmPasswordPlaceholder')}
                aria-invalid={Boolean(errors.confirmPassword)}
                className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p role="alert" className="mt-1 text-xs text-status-overdue">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-surface-subtle p-3.5 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <input
                  id="register-terms"
                  type="checkbox"
                  required
                  aria-invalid={Boolean(errors.termsAccepted)}
                  className="mt-1 h-4 w-4 rounded border-border-subtle text-brand-text focus:ring-brand-500"
                  {...register('termsAccepted')}
                />
                <FormLabel htmlFor="register-terms" required className="text-xs text-text-primary leading-relaxed">
                  {t('auth.register.termsLabel')}
                </FormLabel>
              </div>
              {errors.termsAccepted && (
                <p role="alert" className="text-xs text-status-overdue">
                  {errors.termsAccepted.message}
                </p>
              )}

              <div className="flex items-start gap-2.5">
                <input
                  id="register-age"
                  type="checkbox"
                  required
                  aria-invalid={Boolean(errors.minimumAgeConfirmed)}
                  className="mt-1 h-4 w-4 rounded border-border-subtle text-brand-text focus:ring-brand-500"
                  {...register('minimumAgeConfirmed')}
                />
                <FormLabel htmlFor="register-age" required className="text-xs text-text-primary leading-relaxed">
                  {t('auth.register.minimumAgeLabel')}
                </FormLabel>
              </div>
              {errors.minimumAgeConfirmed && (
                <p role="alert" className="text-xs text-status-overdue">
                  {errors.minimumAgeConfirmed.message}
                </p>
              )}

              <div className="flex items-start gap-2 pt-1 text-[11px] text-text-muted">
                <ShieldCheck className="w-4 h-4 shrink-0 text-brand-text mt-0.5" />
                <span>{t('auth.register.termsSummary')}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
            </button>

            <p className="text-center text-xs text-text-secondary pt-2">
              {t('auth.register.alreadyHaveAccount')}{' '}
              <Link to="/login" className="font-semibold text-brand-text hover:text-brand-text-hover">
                {t('auth.register.goToLogin')}
              </Link>
            </p>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
