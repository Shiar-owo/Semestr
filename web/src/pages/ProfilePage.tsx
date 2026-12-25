import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Globe, Monitor, Moon, Sun } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormLabel, RequiredFieldsNote } from '@/components/FormLabel';
import { useAuth } from '@/features/auth/AuthContext';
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
import {
  DEFAULT_TIMEZONE,
  formatUtcInTimeZone,
  resolveDateFormat,
} from '@/lib/date/utc';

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
  const { theme, setTheme } = useTheme();
  const [email, setEmail] = useState<string>(user?.email ?? '');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
      name: user?.name ?? '',
      timezone: user?.timezone || DEFAULT_TIMEZONE,
      dateFormat: resolveDateFormat(user?.dateFormat),
      educationLevel: user?.educationLevel ?? '',
      defaultReminderMinutes:
        user?.defaultReminderMinutes === null || user?.defaultReminderMinutes === undefined
          ? ''
          : String(user.defaultReminderMinutes),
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
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setLoadError(null);
      try {
        const { data, error } = await apiClient.GET('/users/me');
        if (!active) {
          return;
        }
        if (error || !data) {
          setLoadError(parseApiError(error, t('pages.profile.loadError')));
          return;
        }
        setEmail(data.email);
        reset(toFormValues(data));
        updateUser(data);
      } catch {
        if (active) {
          setLoadError(t('errors.network'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [reset, t, updateUser]);

  const handleUseDeviceTimezone = () => {
    setValue('timezone', getDeviceTimezone(), { shouldDirty: true, shouldValidate: true });
    setSuccessMessage(null);
  };

  const onSubmit = async (values: ProfileFormValues) => {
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

      setEmail(data.email);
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
                disabled={isSubmitting}
                className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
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
    </section>
  );
}
