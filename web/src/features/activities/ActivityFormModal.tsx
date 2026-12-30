import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ActivityDto } from '@/lib/api/schema';
import type { DateFormatPreference } from '@/lib/api/types';
import { DEFAULT_DATE_FORMAT, DEFAULT_TIMEZONE } from '@/lib/date/utc';
import { ActivityForm, type ActivityFormSubmitMeta } from './ActivityForm';
import type { ActivityFormValues } from './activitySchema';

export type { ActivityFormSubmitMeta };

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
  const isEditing = Boolean(activity);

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
  const isQuickMode = !isEditing && initialMode === 'quick';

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

        <ActivityForm
          activity={activity}
          initialMode={initialMode}
          defaultDateKey={defaultDateKey}
          timeZone={timeZone}
          dateFormat={dateFormat}
          submitError={submitError}
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}
