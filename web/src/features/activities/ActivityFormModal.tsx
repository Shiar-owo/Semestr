import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormLabel, RequiredFieldsNote } from '@/components/FormLabel';
import { CourseSelect } from '@/features/courses/CourseSelect';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import type { ActivityDto } from '@/lib/api/schema';
import type { ActivityPriority, ActivityType, DateFormatPreference } from '@/lib/api/types';
import { DEFAULT_DATE_FORMAT, DEFAULT_TIMEZONE } from '@/lib/date/utc';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';
import { activitySchema, type ActivityFormValues } from './activitySchema';
import {
  formatLocalDatePreview,
  formatLocalDateTimePreview,
  getDefaultDueDateLocal,
  utcIsoToDateInput,
  utcIsoToDateTimeLocal,
} from './dateTimeInput';

const ACTIVITY_TYPES: ActivityType[] = ['TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO'];
const ACTIVITY_PRIORITIES: ActivityPriority[] = ['ALTA', 'MEDIA', 'BAJA'];
const REMINDER_OPTIONS = [15, 30, 60, 120, 1440, 2880, 10080] as const;

export interface ActivityFormSubmitMeta {
  quickMode: boolean;
}

interface ActivityFormModalProps {
  open: boolean;
  activity: ActivityDto | null;
  initialMode?: 'quick' | 'full';
  defaultDateKey?: string;
  timeZone?: string;
  dateFormat?: DateFormatPreference;
  submitError: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: ActivityFormValues, meta?: ActivityFormSubmitMeta) => Promise<void>;
}

function getDefaultValues(
  activity: ActivityDto | null,
  timeZone: string,
  defaultDateKey?: string,
): ActivityFormValues {
  if (!activity) {
    const validDateKey =
      defaultDateKey && /^\d{4}-\d{2}-\d{2}$/.test(defaultDateKey)
        ? defaultDateKey
        : null;
    const defaultLocal = validDateKey
      ? `${validDateKey}T23:59`
      : getDefaultDueDateLocal(timeZone);
    return {
      title: '',
      allDay: false,
      dueDateLocal: defaultLocal,
      dueDateOnly: validDateKey ?? defaultLocal.slice(0, 10),
      endDateLocal: '',
      courseId: '',
      type: 'TAREA',
      priority: 'MEDIA',
      remindBeforeMinutes: '',
      description: '',
    };
  }

  return {
    title: activity.title,
    allDay: Boolean(activity.allDay),
    dueDateLocal: utcIsoToDateTimeLocal(activity.dueDate, timeZone),
    dueDateOnly: utcIsoToDateInput(activity.dueDate, timeZone),
    endDateLocal: activity.endDate ? utcIsoToDateTimeLocal(activity.endDate, timeZone) : '',
    courseId: activity.courseId ?? '',
    type: activity.type,
    priority: activity.priority,
    remindBeforeMinutes:
      activity.remindBeforeMinutes !== null && activity.remindBeforeMinutes !== undefined
        ? String(activity.remindBeforeMinutes)
        : '',
    description: activity.description ?? '',
  };
}

export function ActivityFormModal({
  open,
  activity,
  initialMode = 'full',
  defaultDateKey,
  timeZone = DEFAULT_TIMEZONE,
  dateFormat = DEFAULT_DATE_FORMAT,
  submitError,
  isSubmitting,
  onClose,
  onSubmit,
}: ActivityFormModalProps) {
  const { t } = useTranslation();
  const { isOnline } = useOnlineStatus();
  const isEditing = Boolean(activity);
  const coursesQuery = useCoursesQuery({ archived: false, enabled: open });
  const courses = coursesQuery.data ?? [];
  const [expanded, setExpanded] = useState<boolean>(isEditing || initialMode !== 'quick');
  const [hasEndDate, setHasEndDate] = useState<boolean>(Boolean(activity?.endDate));

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: getDefaultValues(activity, timeZone, defaultDateKey),
  });

  const allDay = watch('allDay');
  const courseId = watch('courseId');
  const typeValue = watch('type');
  const priorityValue = watch('priority');
  const dueDateLocalValue = watch('dueDateLocal');
  const dueDateOnlyValue = watch('dueDateOnly');
  const endDateLocalValue = watch('endDateLocal');

  const dueDatePreview = allDay
    ? formatLocalDatePreview(dueDateOnlyValue, timeZone, dateFormat)
    : formatLocalDateTimePreview(dueDateLocalValue, timeZone, dateFormat);
  const endDatePreview = formatLocalDateTimePreview(endDateLocalValue, timeZone, dateFormat);

  const handleAllDayChange = (checked: boolean) => {
    setValue('allDay', checked, { shouldDirty: true, shouldValidate: true });
    if (checked) {
      const currentLocal = getValues('dueDateLocal');
      if (currentLocal && currentLocal.length >= 10) {
        setValue('dueDateOnly', currentLocal.slice(0, 10), { shouldDirty: true });
      }
      setHasEndDate(false);
      setValue('endDateLocal', '', { shouldDirty: true, shouldValidate: true });
    } else {
      const currentDate = getValues('dueDateOnly');
      if (currentDate && /^\d{4}-\d{2}-\d{2}$/.test(currentDate)) {
        setValue('dueDateLocal', `${currentDate}T23:59`, { shouldDirty: true });
      }
    }
  };

  const handleHasEndDateChange = (checked: boolean) => {
    setHasEndDate(checked);
    if (!checked) {
      setValue('endDateLocal', '', { shouldDirty: true, shouldValidate: true });
    }
  };

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(activity, timeZone, defaultDateKey));
      setExpanded(Boolean(activity) || initialMode !== 'quick');
      setHasEndDate(Boolean(activity?.endDate));
    }
  }, [activity, defaultDateKey, initialMode, open, reset, timeZone]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) {
    return null;
  }

  const titleId = isEditing ? 'edit-activity-modal-title' : 'create-activity-modal-title';
  const isQuickMode = !isEditing && !expanded;
  const showEndDateInput = !allDay && hasEndDate;

  const handleFormSubmit = (values: ActivityFormValues) => {
    if (!isOnline) {
      return Promise.resolve();
    }
    return onSubmit(values, { quickMode: isQuickMode && !hasEndDate });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id={titleId} className="text-lg font-bold tracking-tight">
              {isEditing
                ? t('pages.activities.editTitle')
                : isQuickMode
                  ? t('pages.activities.quickCapture.title')
                  : t('pages.activities.createTitle')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {isEditing
                ? t('pages.activities.editSubtitle')
                : isQuickMode
                  ? t('pages.activities.quickCapture.subtitle')
                  : t('pages.activities.createSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('pages.activities.cancel')}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
          <RequiredFieldsNote />
          {!isOnline && (
            <div
              role="alert"
              className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-3.5 py-2.5 text-sm text-amber-900 dark:text-amber-200"
            >
              {t('offline.mutationBlocked')}
            </div>
          )}
          {submitError && (
            <div
              role="alert"
              className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
            >
              {submitError}
            </div>
          )}

          <div>
            <FormLabel htmlFor="activity-title" required>
              {t('pages.activities.form.titleLabel')}
            </FormLabel>
            <input
              id="activity-title"
              type="text"
              required
              autoFocus
              placeholder={t('pages.activities.form.titlePlaceholder')}
              aria-invalid={Boolean(errors.title)}
              className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              {...register('title')}
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-status-overdue">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              {allDay ? (
                <>
                  <FormLabel htmlFor="activity-due-date" required>
                    {t('pages.activities.form.dueDateOnlyLabel')}
                  </FormLabel>
                  <input
                    id="activity-due-date"
                    type="date"
                    required
                    aria-invalid={Boolean(errors.dueDateOnly)}
                    className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    {...register('dueDateOnly')}
                  />
                  {dueDatePreview && (
                    <p
                      data-testid="activity-due-date-preview"
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-text"
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {dueDatePreview} · {t('pages.activities.allDayBadge')}
                      </span>
                    </p>
                  )}
                  {errors.dueDateOnly && (
                    <p role="alert" className="mt-1 text-xs text-status-overdue">
                      {errors.dueDateOnly.message}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <FormLabel htmlFor="activity-due-date" required>
                    {showEndDateInput
                      ? t('pages.activities.form.startDateLabel')
                      : t('pages.activities.form.dueDateLabel')}
                  </FormLabel>
                  <input
                    id="activity-due-date"
                    type="datetime-local"
                    required
                    aria-invalid={Boolean(errors.dueDateLocal)}
                    className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    {...register('dueDateLocal')}
                  />
                  {dueDatePreview && (
                    <p
                      data-testid="activity-due-date-preview"
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-text"
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>{dueDatePreview}</span>
                    </p>
                  )}
                  {errors.dueDateLocal && (
                    <p role="alert" className="mt-1 text-xs text-status-overdue">
                      {errors.dueDateLocal.message}
                    </p>
                  )}
                </>
              )}

              <label
                htmlFor="activity-all-day"
                title={t('pages.activities.form.allDayHint')}
                className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-text-secondary cursor-pointer select-none"
              >
                <input
                  id="activity-all-day"
                  type="checkbox"
                  checked={allDay}
                  onChange={(event) => handleAllDayChange(event.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border-subtle text-brand-600 focus:ring-brand-500"
                />
                <span>{t('pages.activities.form.allDayLabel')}</span>
              </label>
            </div>

            <div>
              <FormLabel htmlFor="activity-course">
                {t('pages.activities.form.courseLabel')}
              </FormLabel>
              <CourseSelect
                id="activity-course"
                courses={courses}
                value={courseId}
                emptyLabel={t('pages.activities.form.courseNone')}
                disabled={isSubmitting || !isOnline}
                onChange={(nextCourseId) =>
                  setValue('courseId', nextCourseId, { shouldDirty: true, shouldValidate: true })
                }
              />
            </div>
          </div>

          <div>
            <FormLabel htmlFor="activity-description">
              {t('pages.activities.form.descriptionLabel')}
            </FormLabel>
            <textarea
              id="activity-description"
              rows={2}
              placeholder={t('pages.activities.form.descriptionPlaceholder')}
              aria-invalid={Boolean(errors.description)}
              className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
              {...register('description')}
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs text-status-overdue">
                {errors.description.message}
              </p>
            )}
          </div>

          {!isEditing && initialMode === 'quick' && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-subtle/50 hover:bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-brand-text transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                {expanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>{t('pages.activities.quickCapture.lessOptions')}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>{t('pages.activities.quickCapture.moreOptions')}</span>
                  </>
                )}
              </span>
              {!expanded && (
                <span className="font-medium text-text-muted">
                  {t(`activityType.${typeValue}`)} · {t(`priority.${priorityValue}`)}
                </span>
              )}
            </button>
          )}

          {expanded && (
            <div className="space-y-4 rounded-xl border border-border-subtle bg-surface-subtle/40 p-3.5">
              {!allDay && (
                <div className="space-y-3">
                  <label
                    htmlFor="activity-has-end-date"
                    className="flex items-start gap-2.5 cursor-pointer select-none"
                  >
                    <input
                      id="activity-has-end-date"
                      type="checkbox"
                      checked={hasEndDate}
                      onChange={(event) => handleHasEndDateChange(event.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-border-subtle text-brand-600 focus:ring-brand-500"
                    />
                    <span className="text-sm">
                      <span className="font-medium block">
                        {t('pages.activities.form.hasEndDateLabel')}
                      </span>
                      <span className="text-xs text-text-muted block">
                        {t('pages.activities.form.hasEndDateHint')}
                      </span>
                    </span>
                  </label>

                  {showEndDateInput && (
                    <div>
                      <FormLabel htmlFor="activity-end-date">
                        {t('pages.activities.form.endDateLabel')}
                      </FormLabel>
                      <input
                        id="activity-end-date"
                        type="datetime-local"
                        min={dueDateLocalValue || undefined}
                        aria-invalid={Boolean(errors.endDateLocal)}
                        className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                        {...register('endDateLocal')}
                      />
                      {endDatePreview && (
                        <p
                          data-testid="activity-end-date-preview"
                          className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-text"
                        >
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>{endDatePreview}</span>
                        </p>
                      )}
                      <p className="mt-1 text-xs text-text-muted">
                        {t('pages.activities.form.endDateHint')}
                      </p>
                      {errors.endDateLocal && (
                        <p role="alert" className="mt-1 text-xs text-status-overdue">
                          {errors.endDateLocal.message}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FormLabel htmlFor="activity-type">
                    {t('pages.activities.form.typeLabel')}
                  </FormLabel>
                  <select
                    id="activity-type"
                    className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    {...register('type')}
                  >
                    {ACTIVITY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {t(`activityType.${type}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <FormLabel htmlFor="activity-priority">
                    {t('pages.activities.form.priorityLabel')}
                  </FormLabel>
                  <select
                    id="activity-priority"
                    className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    {...register('priority')}
                  >
                    {ACTIVITY_PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {t(`priority.${priority}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <FormLabel htmlFor="activity-reminder">
                  {t('pages.activities.form.reminderLabel')}
                </FormLabel>
                <select
                  id="activity-reminder"
                  className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  {...register('remindBeforeMinutes')}
                >
                  <option value="">{t('pages.activities.form.reminderUseDefault')}</option>
                  {REMINDER_OPTIONS.map((minutes) => (
                    <option key={minutes} value={String(minutes)}>
                      {t(`pages.profile.reminderOptions.${minutes}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              {t('pages.activities.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting
                ? t('pages.activities.saving')
                : isEditing
                  ? t('pages.activities.saveChanges')
                  : t('pages.activities.createAction')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
