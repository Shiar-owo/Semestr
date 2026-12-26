import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormLabel, RequiredFieldsNote } from '@/components/FormLabel';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import type { CourseDto } from '@/lib/api/schema';
import { COURSE_COLOR_PALETTE, DEFAULT_COURSE_COLOR } from './courseColors';
import { courseSchema, type CourseFormValues } from './courseSchema';

interface CourseFormModalProps {
  open: boolean;
  course: CourseDto | null;
  submitError: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: CourseFormValues) => Promise<void>;
}

function getDefaultValues(course: CourseDto | null): CourseFormValues {
  if (!course) {
    return {
      name: '',
      code: '',
      professor: '',
      period: '',
      description: '',
      color: DEFAULT_COURSE_COLOR,
    };
  }
  return {
    name: course.name,
    code: course.code ?? '',
    professor: course.professor ?? '',
    period: course.period ?? '',
    description: course.description ?? '',
    color: course.color || DEFAULT_COURSE_COLOR,
  };
}

export function CourseFormModal({
  open,
  course,
  submitError,
  isSubmitting,
  onClose,
  onSubmit,
}: CourseFormModalProps) {
  const { t } = useTranslation();
  const { isOnline } = useOnlineStatus();
  const isEditing = Boolean(course);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: getDefaultValues(course),
  });

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(course));
    }
  }, [course, open, reset]);

  if (!open) {
    return null;
  }

  const selectedColor = (watch('color') || DEFAULT_COURSE_COLOR).toUpperCase();
  const titleId = isEditing ? 'edit-course-modal-title' : 'create-course-modal-title';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id={titleId} className="text-lg font-bold tracking-tight">
              {isEditing ? t('pages.courses.editTitle') : t('pages.courses.createTitle')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {isEditing ? t('pages.courses.editSubtitle') : t('pages.courses.createSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('pages.courses.cancel')}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) => {
            if (!isOnline) {
              return Promise.resolve();
            }
            return onSubmit(values);
          })}
          noValidate
          className="space-y-4"
        >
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
            <FormLabel htmlFor="course-name" required>
              {t('pages.courses.form.nameLabel')}
            </FormLabel>
            <input
              id="course-name"
              type="text"
              required
              placeholder={t('pages.courses.form.namePlaceholder')}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="course-code" className="block text-sm font-medium mb-1">
                {t('pages.courses.form.codeLabel')}
              </label>
              <input
                id="course-code"
                type="text"
                placeholder={t('pages.courses.form.codePlaceholder')}
                aria-invalid={Boolean(errors.code)}
                className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                {...register('code')}
              />
              {errors.code && (
                <p role="alert" className="mt-1 text-xs text-status-overdue">
                  {errors.code.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="course-period" className="block text-sm font-medium mb-1">
                {t('pages.courses.form.periodLabel')}
              </label>
              <input
                id="course-period"
                type="text"
                placeholder={t('pages.courses.form.periodPlaceholder')}
                aria-invalid={Boolean(errors.period)}
                className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                {...register('period')}
              />
              {errors.period && (
                <p role="alert" className="mt-1 text-xs text-status-overdue">
                  {errors.period.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="course-professor" className="block text-sm font-medium mb-1">
              {t('pages.courses.form.professorLabel')}
            </label>
            <input
              id="course-professor"
              type="text"
              placeholder={t('pages.courses.form.professorPlaceholder')}
              aria-invalid={Boolean(errors.professor)}
              className="w-full rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              {...register('professor')}
            />
            {errors.professor && (
              <p role="alert" className="mt-1 text-xs text-status-overdue">
                {errors.professor.message}
              </p>
            )}
          </div>

          <div>
            <FormLabel htmlFor="course-description">
              {t('pages.courses.form.descriptionLabel')}
            </FormLabel>
            <textarea
              id="course-description"
              rows={3}
              placeholder={t('pages.courses.form.descriptionPlaceholder')}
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

          <div className="space-y-2">
            <FormLabel htmlFor="course-color" required className="block text-sm font-medium">
              {t('pages.courses.form.colorLabel')}
            </FormLabel>
            <div className="flex flex-wrap items-center gap-2">
              {COURSE_COLOR_PALETTE.map((swatch) => {
                const isSelected = selectedColor === swatch.hex.toUpperCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={t(swatch.labelKey)}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setValue('color', swatch.hex, { shouldDirty: true, shouldValidate: true })
                    }
                    style={{ backgroundColor: swatch.hex }}
                    className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-offset-surface-card ring-brand-500 scale-110'
                        : 'hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
            <input
              id="course-color"
              type="text"
              required
              placeholder="#2563EB"
              aria-invalid={Boolean(errors.color)}
              className="w-36 rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-brand-500"
              {...register('color')}
            />
            {errors.color && (
              <p role="alert" className="text-xs text-status-overdue">
                {errors.color.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              {t('pages.courses.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting
                ? t('pages.courses.saving')
                : isEditing
                  ? t('pages.courses.saveChanges')
                  : t('pages.courses.createAction')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
