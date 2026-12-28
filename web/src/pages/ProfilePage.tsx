import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Copy, Globe, Link2, Monitor, Moon, RefreshCw, ShieldAlert, Sun, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { FormLabel, RequiredFieldsNote } from '@/components/FormLabel';
import { useAuth } from '@/features/auth/AuthContext';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import {
  DATE_FORMAT_OPTION_VALUES,
  EDUCATION_LEVEL_VALUES,
  profileSchema,
  type ProfileFormValues,
} from '@/features/profile/profileSchema';
import { getDeviceTimezone, getSupportedTimezones } from '@/features/profile/timezones';
import { useTheme } from '@/features/theme/ThemeContext';
import type { ThemePreference } from '@/features/theme/themeStorage';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { UserProfileDto } from '@/lib/api/schema';
import type { EducationLevel } from '@/lib/api/types';
import { buildCalendarFeedUrl } from '@/lib/env';
import { trackEvent } from '@/lib/observability/analytics';
import {
  DEFAULT_TIMEZONE,
  formatUtcInTimeZone,
  resolveDateFormat,
} from '@/lib/date/utc';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useProfileQuery } from '@/lib/queries/useProfileQuery';

const PRESET_REMINDER_MINUTES = [15, 30, 60, 120, 1440, 2880, 10080] as const;
const DATE_FORMAT_PREVIEW_ISO = '2026-12-26T04:59:00Z'; // Viernes 25 dic 2026, 23:59 en America/Lima

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  labelKey: string;
  icon: typeof Sun;
}> = [
  { value: 'light', labelKey: 'theme.light', icon: Sun },
  { value: 'dark', labelKey: 'theme.dark', icon: Moon },
  { value: 'system', labelKey: 'theme.system', icon: Monitor },
];

function toFormValues(profile: UserProfileDto): ProfileFormValues {
  return {
    name: profile.name,
    timezone: profile.timezone || DEFAULT_TIMEZONE,
    dateFormat: resolveDateFormat(profile.dateFormat),
    educationLevel: profile.educationLevel ?? '',
    defaultReminderMinutes:
      profile.defaultReminderMinutes === null || profile.defaultReminderMinutes === undefined
        ? ''
        : String(profile.defaultReminderMinutes),
  };
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const profileQuery = useProfileQuery();
  const effectiveProfile = profileQuery.data ?? (!isOnline ? user : null);
  const loading = isOnline && !profileQuery.data && profileQuery.isLoading;
  const loadError =
    !effectiveProfile && profileQuery.isError
      ? profileQuery.error.message || t('pages.profile.loadError')
      : null;

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [generatedFeedUrl, setGeneratedFeedUrl] = useState<string | null>(null);
  const [icsBusy, setIcsBusy] = useState<'generate' | 'revoke' | null>(null);
  const [icsError, setIcsError] = useState<string | null>(null);
  const [icsSuccess, setIcsSuccess] = useState<string | null>(null);
  const [icsCopied, setIcsCopied] = useState(false);
  const [icsConfirm, setIcsConfirm] = useState<'regenerate' | 'revoke' | null>(null);
  const lastSyncedProfileKeyRef = useRef<string | null>(null);

  const email = effectiveProfile?.email ?? user?.email ?? '';
  const hasCalendarToken = Boolean(effectiveProfile?.hasCalendarToken ?? user?.hasCalendarToken);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: effectiveProfile?.name ?? user?.name ?? '',
      timezone: effectiveProfile?.timezone || user?.timezone || DEFAULT_TIMEZONE,
      dateFormat: resolveDateFormat(effectiveProfile?.dateFormat ?? user?.dateFormat),
      educationLevel: effectiveProfile?.educationLevel ?? user?.educationLevel ?? '',
      defaultReminderMinutes:
        effectiveProfile?.defaultReminderMinutes === null ||
        effectiveProfile?.defaultReminderMinutes === undefined
          ? ''
          : String(effectiveProfile.defaultReminderMinutes),
    },
  });

  const currentTimezone = watch('timezone');
  const currentDateFormat = watch('dateFormat');
  const currentReminder = watch('defaultReminderMinutes');

  const dateFormatPreview = useMemo(
    () =>
      formatUtcInTimeZone(
        DATE_FORMAT_PREVIEW_ISO,
        currentTimezone || DEFAULT_TIMEZONE,
        resolveDateFormat(currentDateFormat),
      ),
    [currentDateFormat, currentTimezone],
  );

  const timezones = useMemo(() => getSupportedTimezones(currentTimezone), [currentTimezone]);

  const reminderOptions = useMemo(() => {
    const items: Array<{ value: string; label: string }> = PRESET_REMINDER_MINUTES.map((minutes) => ({
      value: String(minutes),
      label: t(`pages.profile.reminderOptions.${minutes}`),
    }));

    if (
      currentReminder !== '' &&
      !PRESET_REMINDER_MINUTES.includes(Number(currentReminder) as (typeof PRESET_REMINDER_MINUTES)[number])
    ) {
      items.push({
        value: currentReminder,
        label: t('pages.profile.reminderCustomMinutes', { count: Number(currentReminder) }),
      });
    }

    return items;
  }, [currentReminder, t]);

  useEffect(() => {
    const data = profileQuery.data;
    if (!data) {
      return;
    }
    const syncKey = `${data.id}:${profileQuery.dataUpdatedAt}`;
    if (lastSyncedProfileKeyRef.current === syncKey) {
      return;
    }
    lastSyncedProfileKeyRef.current = syncKey;
    reset(toFormValues(data));
    updateUser(data);
  }, [profileQuery.data, profileQuery.dataUpdatedAt, reset, updateUser]);

  useEffect(() => {
    if (location.hash === '#ics' && !loading) {
      document.getElementById('ics')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [loading, location.hash]);

  const handleUseDeviceTimezone = () => {
    if (!isOnline) {
      return;
    }
    setValue('timezone', getDeviceTimezone(), { shouldDirty: true, shouldValidate: true });
    setSuccessMessage(null);
  };

  const syncHasCalendarToken = (active: boolean) => {
    const baseProfile = profileQuery.data ?? user;
    if (!baseProfile) {
      return;
    }
    const next: UserProfileDto = { ...baseProfile, hasCalendarToken: active };
    queryClient.setQueryData<UserProfileDto>(queryKeys.profile, next);
    updateUser(next);
  };

  const handleGenerateIcs = async () => {
    if (!isOnline) {
      setIcsError(t('offline.mutationBlocked'));
      return;
    }
    const isRegenerate = hasCalendarToken;
    setIcsError(null);
    setIcsSuccess(null);
    setIcsCopied(false);
    setIcsConfirm(null);
    setIcsBusy('generate');
    try {
      const { data, error } = await apiClient.POST('/users/me/calendar-token');
      if (error || !data) {
        setIcsError(parseApiError(error, t('errors.generic')));
        return;
      }
      setGeneratedFeedUrl(buildCalendarFeedUrl(data.feedPath));
      syncHasCalendarToken(true);
      trackEvent('ics_link_generated', { regenerated: isRegenerate });
      setIcsSuccess(
        isRegenerate
          ? t('pages.profile.ics.regeneratedSuccess')
          : t('pages.profile.ics.generatedSuccess'),
      );
    } catch {
      setIcsError(t('errors.network'));
    } finally {
      setIcsBusy(null);
    }
  };

  const handleRevokeIcs = async () => {
    if (!isOnline) {
      setIcsError(t('offline.mutationBlocked'));
      return;
    }
    setIcsError(null);
    setIcsSuccess(null);
    setIcsCopied(false);
    setIcsConfirm(null);
    setIcsBusy('revoke');
    try {
      const { error } = await apiClient.DELETE('/users/me/calendar-token');
      if (error) {
        setIcsError(parseApiError(error, t('errors.generic')));
        return;
      }
      setGeneratedFeedUrl(null);
      syncHasCalendarToken(false);
      trackEvent('ics_link_revoked');
      setIcsSuccess(t('pages.profile.ics.revokedSuccess'));
    } catch {
      setIcsError(t('errors.network'));
    } finally {
      setIcsBusy(null);
    }
  };

  const handleCopyIcsUrl = async () => {
    if (!generatedFeedUrl) {
      return;
    }
    try {
      await navigator.clipboard?.writeText(generatedFeedUrl);
      setIcsCopied(true);
    } catch {
      setIcsCopied(false);
    }
  };

  const onSubmit = async (values: ProfileFormValues) => {
    if (!isOnline) {
      setSubmitError(t('offline.mutationBlocked'));
      return;
    }
    setSubmitError(null);
    setSuccessMessage(null);

    try {
      const { data, error } = await apiClient.PATCH('/users/me', {
        body: {
          name: values.name.trim(),
          timezone: values.timezone,
          dateFormat: values.dateFormat,
          educationLevel:
            values.educationLevel === '' ? null : (values.educationLevel as EducationLevel),
          defaultReminderMinutes:
            values.defaultReminderMinutes === '' ? null : Number(values.defaultReminderMinutes),
        },
      });

      if (error || !data) {
        setSubmitError(parseApiError(error, t('errors.generic')));
        return;
      }

      queryClient.setQueryData<UserProfileDto>(queryKeys.profile, data);
      reset(toFormValues(data));
      updateUser(data);
      setSuccessMessage(t('pages.profile.success'));
    } catch {
      setSubmitError(t('errors.network'));
    }
  };

  return (
    <section className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('pages.profile.title')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('pages.profile.subtitle')}</p>
      </header>

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-sm">
        {loading ? (
          <p className="text-sm text-text-secondary">{t('pages.profile.loading')}</p>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
          >
            {loadError}
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <RequiredFieldsNote />
            {submitError && (
              <div
                role="alert"
                className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
              >
                {submitError}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl bg-status-done-bg border border-status-done-border px-3.5 py-2.5 text-sm text-status-done font-medium"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <div>
              <FormLabel htmlFor="profile-name" required>
                {t('pages.profile.nameLabel')}
              </FormLabel>
              <input
                id="profile-name"
                type="text"
                required
                autoComplete="name"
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
              <label htmlFor="profile-email" className="block text-sm font-medium mb-1">
                {t('pages.profile.emailLabel')}
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                readOnly
                className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-sm text-text-secondary"
              />
              <p className="mt-1 text-xs text-text-muted">{t('pages.profile.emailHint')}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FormLabel htmlFor="profile-timezone" required>
                  {t('pages.profile.timezoneLabel')}
                </FormLabel>
                <select
                  id="profile-timezone"
                  required
                  aria-invalid={Boolean(errors.timezone)}
                  className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  {...register('timezone')}
                >
                  {timezones.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-text-muted">{t('pages.profile.timezoneHint')}</p>
                  <button
                    type="button"
                    onClick={handleUseDeviceTimezone}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text hover:text-brand-text-hover cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{t('pages.profile.useDeviceTimezone')}</span>
                  </button>
                </div>
                {errors.timezone && (
                  <p role="alert" className="mt-1 text-xs text-status-overdue">
                    {errors.timezone.message}
                  </p>
                )}
              </div>

              <div>
                <FormLabel htmlFor="profile-date-format" required>
                  {t('pages.profile.dateFormatLabel')}
                </FormLabel>
                <select
                  id="profile-date-format"
                  required
                  aria-invalid={Boolean(errors.dateFormat)}
                  className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  {...register('dateFormat')}
                >
                  {DATE_FORMAT_OPTION_VALUES.map((format) => (
                    <option key={format} value={format}>
                      {t(`pages.profile.dateFormatOptions.${format}`)}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-text-muted">{t('pages.profile.dateFormatHint')}</p>
                <p
                  data-testid="date-format-preview"
                  className="mt-1 text-xs font-medium text-brand-text"
                >
                  {t('pages.profile.dateFormatPreview', { sample: dateFormatPreview })}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="profile-education-level" className="block text-sm font-medium mb-1">
                {t('pages.profile.educationLevelLabel')}
              </label>
              <select
                id="profile-education-level"
                className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                {...register('educationLevel')}
              >
                <option value="">{t('pages.profile.educationLevelNone')}</option>
                {EDUCATION_LEVEL_VALUES.map((level) => (
                  <option key={level} value={level}>
                    {t(`educationLevel.${level}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-default-reminder" className="block text-sm font-medium mb-1">
                {t('pages.profile.defaultReminderLabel')}
              </label>
              <select
                id="profile-default-reminder"
                className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                {...register('defaultReminderMinutes')}
              >
                <option value="">{t('pages.profile.reminderNone')}</option>
                {reminderOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !isOnline}
                title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSubmitting ? t('pages.profile.saving') : t('pages.profile.save')}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold tracking-tight">{t('theme.appearanceTitle')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('theme.appearanceSubtitle')}</p>
        </div>

        <div
          role="group"
          aria-label={t('theme.appearanceTitle')}
          className="grid grid-cols-3 gap-2"
        >
          {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }) => {
            const isSelected = theme === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setTheme(value)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50 text-brand-text'
                    : 'border-border-subtle bg-surface-card text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section
        id="ics"
        aria-labelledby="profile-ics-heading"
        className="rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-brand-text shrink-0" />
              <h2 id="profile-ics-heading" className="text-base font-bold tracking-tight">
                {t('pages.profile.ics.title')}
              </h2>
            </div>
            <p className="text-xs text-text-secondary">{t('pages.profile.ics.subtitle')}</p>
          </div>
          <span
            data-testid="ics-status-badge"
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
              hasCalendarToken
                ? 'bg-status-done-bg border-status-done-border text-status-done'
                : 'bg-surface-subtle border-border-subtle text-text-secondary'
            }`}
          >
            {hasCalendarToken
              ? t('pages.profile.ics.statusActive')
              : t('pages.profile.ics.statusInactive')}
          </span>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-surface-subtle border border-border-subtle px-3.5 py-2.5 text-xs text-text-secondary">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>{t('pages.profile.ics.privacyNotice')}</span>
        </div>

        {icsError && (
          <div
            role="alert"
            className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
          >
            {icsError}
          </div>
        )}

        {icsSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl bg-status-done-bg border border-status-done-border px-3.5 py-2.5 text-sm text-status-done font-medium"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{icsSuccess}</span>
          </div>
        )}

        {generatedFeedUrl && (
          <div className="space-y-2 rounded-xl border border-brand-500/30 bg-brand-50/60 p-3.5">
            <label htmlFor="ics-feed-url-input" className="block text-xs font-semibold text-brand-text">
              {t('pages.profile.ics.urlLabel')}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="ics-feed-url-input"
                data-testid="ics-feed-url"
                type="text"
                readOnly
                value={generatedFeedUrl}
                className="flex-1 min-w-0 rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-xs font-mono text-text-primary"
              />
              <button
                type="button"
                onClick={() => void handleCopyIcsUrl()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {icsCopied ? t('pages.profile.ics.copied') : t('pages.profile.ics.copy')}
                </span>
              </button>
            </div>
            <p className="text-[11px] text-text-muted">{t('pages.profile.ics.oneTimeNotice')}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!hasCalendarToken ? (
            <button
              type="button"
              disabled={icsBusy !== null || !isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              onClick={() => void handleGenerateIcs()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>
                {icsBusy === 'generate'
                  ? t('pages.profile.ics.generating')
                  : t('pages.profile.ics.generate')}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={icsBusy !== null || !isOnline}
                title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                onClick={() => setIcsConfirm('regenerate')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-semibold text-text-primary cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {icsBusy === 'generate'
                    ? t('pages.profile.ics.regenerating')
                    : t('pages.profile.ics.regenerate')}
                </span>
              </button>
              <button
                type="button"
                disabled={icsBusy !== null || !isOnline}
                title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                onClick={() => setIcsConfirm('revoke')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-status-overdue-border bg-status-overdue-bg text-status-overdue hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {icsBusy === 'revoke'
                    ? t('pages.profile.ics.revoking')
                    : t('pages.profile.ics.revoke')}
                </span>
              </button>
            </>
          )}
        </div>

        {icsConfirm && (
          <div className="rounded-xl border border-status-overdue-border bg-status-overdue-bg p-3.5 space-y-2.5">
            <p className="text-xs font-medium text-status-overdue">
              {icsConfirm === 'regenerate'
                ? t('pages.profile.ics.confirmRegeneratePrompt')
                : t('pages.profile.ics.confirmRevokePrompt')}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={icsBusy !== null}
                onClick={() => setIcsConfirm(null)}
                className="rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                {t('pages.courses.cancel')}
              </button>
              <button
                type="button"
                disabled={icsBusy !== null}
                onClick={() =>
                  void (icsConfirm === 'regenerate' ? handleGenerateIcs() : handleRevokeIcs())
                }
                className="rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                {icsConfirm === 'regenerate'
                  ? t('pages.profile.ics.confirmRegenerateAction')
                  : t('pages.profile.ics.confirmRevokeAction')}
              </button>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-border-subtle space-y-1.5">
          <h3 className="text-xs font-semibold text-text-primary">
            {t('pages.profile.ics.instructionsTitle')}
          </h3>
          <ul className="space-y-1 text-xs text-text-muted list-disc pl-4">
            <li>{t('pages.profile.ics.instructionsGoogle')}</li>
            <li>{t('pages.profile.ics.instructionsOutlook')}</li>
            <li>{t('pages.profile.ics.instructionsApple')}</li>
          </ul>
        </div>
      </section>
    </section>
  );
}
