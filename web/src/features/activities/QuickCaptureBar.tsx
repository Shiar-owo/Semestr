import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, Plus, Zap } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto } from '@/lib/api/schema';
import { DEFAULT_TIMEZONE, resolveDateFormat } from '@/lib/date/utc';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';
import {
  buildQuickCapturePayload,
  formatLocalDateTimePreview,
  getDefaultDueDateLocal,
} from './dateTimeInput';

interface QuickCaptureBarProps {
  onCreated?: (activity: ActivityDto) => void;
}

export function QuickCaptureBar({ onCreated }: QuickCaptureBarProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const dateFormat = resolveDateFormat(user?.dateFormat);

  const [title, setTitle] = useState('');
  const [dueDateLocal, setDueDateLocal] = useState(() => getDefaultDueDateLocal(timeZone));
  const [courseId, setCourseId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdActivity, setCreatedActivity] = useState<ActivityDto | null>(null);

  const coursesQuery = useCoursesQuery({ archived: false });
  const courses = coursesQuery.data ?? [];
  const controlsDisabled = submitting || !isOnline;

  const dueDatePreview = formatLocalDateTimePreview(dueDateLocal, timeZone, dateFormat);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCreatedActivity(null);

    if (!isOnline) {
      setError(t('offline.mutationBlocked'));
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError(t('pages.activities.validation.titleRequired'));
      return;
    }
    if (trimmedTitle.length > 200) {
      setError(t('pages.activities.validation.titleMax'));
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueDateLocal.trim())) {
      setError(t('pages.activities.validation.dueDateInvalid'));
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: apiError } = await apiClient.POST('/activities', {
        body: buildQuickCapturePayload(
          trimmedTitle,
          dueDateLocal,
          timeZone,
          false,
          undefined,
          courseId,
        ),
      });
      if (apiError || !data) {
        setError(parseApiError(apiError, t('errors.generic')));
        return;
      }
      setTitle('');
      setCourseId('');
      setDueDateLocal(getDefaultDueDateLocal(timeZone));
      setCreatedActivity(data);
      trackEvent('activity_created', { mode: 'quick', allDay: false });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
      window.dispatchEvent(new CustomEvent('semestr:activity-created', { detail: data }));
      onCreated?.(data);
    } catch {
      setError(t('errors.network'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl bg-surface-card border border-border-subtle p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text">
          <Zap className="w-3.5 h-3.5" />
          <span>{t('pages.activities.quickCapture.inlineTitle')}</span>
        </div>
        <span className="text-[11px] text-text-muted hidden sm:inline">
          {isOnline ? t('pages.activities.quickCapture.shortcutHint') : t('offline.readOnlyActionHint')}
        </span>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="flex flex-col lg:flex-row lg:items-start gap-2.5"
      >
        <input
          type="text"
          aria-label={t('pages.activities.form.titleLabel')}
          placeholder={t('pages.activities.quickCapture.inlinePlaceholder')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={controlsDisabled}
          className="flex-1 rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
        />
        <select
          aria-label={t('pages.activities.form.courseLabel')}
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          disabled={controlsDisabled}
          className="rounded-xl border border-border-subtle bg-surface-subtle px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
        >
          <option value="">{t('pages.activities.form.courseNone')}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
        <div className="flex flex-col">
          <input
            type="datetime-local"
            aria-label={t('pages.activities.form.dueDateLabel')}
            value={dueDateLocal}
            onChange={(e) => setDueDateLocal(e.target.value)}
            disabled={controlsDisabled}
            className="rounded-xl border border-border-subtle bg-surface-subtle px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
          />
          {dueDatePreview && (
            <span
              data-testid="quick-capture-date-preview"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-text px-0.5"
            >
              <Calendar className="w-3 h-3 shrink-0" />
              <span>{dueDatePreview}</span>
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={controlsDisabled}
          title={isOnline ? undefined : t('offline.readOnlyActionHint')}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>
            {submitting
              ? t('pages.activities.saving')
              : t('pages.activities.quickCapture.inlineSubmit')}
          </span>
        </button>
      </form>

      {error && (
        <p role="alert" className="text-xs text-status-overdue">
          {error}
        </p>
      )}

      {createdActivity && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t('pages.activities.quickCapture.createdToast', { title: createdActivity.title })}
            </span>
          </span>
          <Link
            to={`/activities/${createdActivity.id}`}
            className="font-semibold underline hover:opacity-80"
          >
            {t('pages.activities.quickCapture.viewDetail')}
          </Link>
        </div>
      )}
    </div>
  );
}
