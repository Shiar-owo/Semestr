import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CourseFormModal } from '@/features/courses/CourseFormModal';
import type { CourseFormValues } from '@/features/courses/courseSchema';
import { OfflineUncachedCard } from '@/features/offline/OfflineUncachedCard';
import { useOnlineStatus } from '@/features/offline/OnlineStatusContext';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { CourseDto } from '@/lib/api/schema';
import type { CourseActivityDeletionAction } from '@/lib/api/types';
import { trackEvent } from '@/lib/observability/analytics';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useCoursesQuery } from '@/lib/queries/useCoursesQuery';

type CourseTab = 'active' | 'archived';

function sortCourses(items: CourseDto[]): CourseDto[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function toOptionalPayloadValue(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function CoursesPage() {
  const { t } = useTranslation();
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<CourseTab>('active');
  const isArchivedTab = activeTab === 'archived';
  const coursesQuery = useCoursesQuery({ archived: isArchivedTab });
  const courses = coursesQuery.data ?? [];
  const showUncachedOffline = !isOnline && !coursesQuery.data && coursesQuery.isPending;
  const loading = !showUncachedOffline && coursesQuery.isLoading;
  const loadError =
    !showUncachedOffline && coursesQuery.isError
      ? coursesQuery.error.message || t('pages.courses.loadError')
      : null;

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [togglingCourseId, setTogglingCourseId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deletingCourse, setDeletingCourse] = useState<CourseDto | null>(null);
  const [deleteActivityAction, setDeleteActivityAction] =
    useState<CourseActivityDeletionAction>('UNLINK');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleTabChange = (nextTab: CourseTab) => {
    if (nextTab === activeTab) {
      return;
    }
    setStatusMessage(null);
    setActionError(null);
    setActiveTab(nextTab);
  };

  const openCreateModal = () => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setEditingCourse(null);
    setFormError(null);
    setStatusMessage(null);
    setActionError(null);
    setFormOpen(true);
  };

  const openEditModal = (course: CourseDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setEditingCourse(course);
    setFormError(null);
    setStatusMessage(null);
    setActionError(null);
    setFormOpen(true);
  };

  const closeFormModal = () => {
    setFormOpen(false);
    setEditingCourse(null);
    setFormError(null);
  };

  const handleSaveCourse = async (values: CourseFormValues) => {
    if (!isOnline) {
      setFormError(t('offline.mutationBlocked'));
      return;
    }
    setFormError(null);
    setIsSubmitting(true);

    const payload = {
      name: values.name.trim(),
      code: toOptionalPayloadValue(values.code),
      professor: toOptionalPayloadValue(values.professor),
      period: toOptionalPayloadValue(values.period),
      description: toOptionalPayloadValue(values.description),
      color: values.color.trim().toUpperCase(),
    };

    try {
      if (editingCourse) {
        const { data, error } = await apiClient.PATCH('/courses/{id}', {
          params: { path: { id: editingCourse.id } },
          body: payload,
        });
        if (error || !data) {
          setFormError(parseApiError(error, t('errors.generic')));
          return;
        }
        queryClient.setQueryData<CourseDto[]>(queryKeys.courses(isArchivedTab), (prev) =>
          sortCourses((prev ?? []).map((item) => (item.id === data.id ? data : item))),
        );
        queryClient.setQueryData(queryKeys.courseDetail(data.id), data);
        setStatusMessage(t('pages.courses.updatedSuccess'));
      } else {
        const { data, error } = await apiClient.POST('/courses', {
          body: payload,
        });
        if (error || !data) {
          setFormError(parseApiError(error, t('errors.generic')));
          return;
        }
        queryClient.setQueryData<CourseDto[]>(queryKeys.courses(false), (prev) =>
          sortCourses([...(prev ?? []), data]),
        );
        queryClient.setQueryData(queryKeys.courseDetail(data.id), data);
        if (activeTab !== 'active') {
          setActiveTab('active');
        }
        trackEvent('course_created');
        setStatusMessage(t('pages.courses.createdSuccess'));
      }
      closeFormModal();
    } catch {
      setFormError(t('errors.network'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleArchive = async (course: CourseDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    const nextArchived = !course.archived;
    setActionError(null);
    setStatusMessage(null);
    setTogglingCourseId(course.id);

    try {
      const { data, error } = await apiClient.PATCH('/courses/{id}', {
        params: { path: { id: course.id } },
        body: { archived: nextArchived },
      });
      if (error || !data) {
        setActionError(parseApiError(error, t('errors.generic')));
        return;
      }
      queryClient.setQueryData<CourseDto[]>(queryKeys.courses(isArchivedTab), (prev) =>
        (prev ?? []).filter((item) => item.id !== course.id),
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses(nextArchived) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
      setStatusMessage(
        nextArchived ? t('pages.courses.archivedSuccess') : t('pages.courses.restoredSuccess'),
      );
    } catch {
      setActionError(t('errors.network'));
    } finally {
      setTogglingCourseId(null);
    }
  };

  const openDeleteModal = (course: CourseDto) => {
    if (!isOnline) {
      setActionError(t('offline.mutationBlocked'));
      return;
    }
    setDeletingCourse(course);
    setDeleteActivityAction('UNLINK');
    setDeleteError(null);
    setStatusMessage(null);
    setActionError(null);
  };

  const closeDeleteModal = () => {
    setDeletingCourse(null);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse) {
      return;
    }
    if (!isOnline) {
      setDeleteError(t('offline.mutationBlocked'));
      return;
    }
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const { error } = await apiClient.DELETE('/courses/{id}', {
        params: {
          path: { id: deletingCourse.id },
          query: { activityAction: deleteActivityAction },
        },
      });
      if (error) {
        setDeleteError(parseApiError(error, t('errors.generic')));
        return;
      }
      queryClient.setQueryData<CourseDto[]>(queryKeys.courses(isArchivedTab), (prev) =>
        (prev ?? []).filter((item) => item.id !== deletingCourse.id),
      );
      queryClient.removeQueries({ queryKey: queryKeys.courseDetail(deletingCourse.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });
      setStatusMessage(t('pages.courses.deletedSuccess'));
      closeDeleteModal();
    } catch {
      setDeleteError(t('errors.network'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pages.courses.title')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('pages.courses.subtitle')}</p>
        </div>
        <button
          type="button"
          disabled={!isOnline}
          title={isOnline ? undefined : t('offline.readOnlyActionHint')}
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('pages.courses.newCourse')}</span>
        </button>
      </header>

      <div
        role="tablist"
        aria-label={t('pages.courses.title')}
        className="inline-flex rounded-xl bg-surface-subtle p-1 border border-border-subtle"
      >
        {(['active', 'archived'] as const).map((tab) => {
          const isSelected = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleTabChange(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-surface-card text-text-primary shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {t(`pages.courses.tabs.${tab}`)}
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-status-done-bg border border-status-done-border px-4 py-2.5 text-sm text-status-done font-medium"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-4 py-2.5 text-sm text-status-overdue"
        >
          {actionError}
        </div>
      )}

      {showUncachedOffline ? (
        <OfflineUncachedCard />
      ) : loading ? (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-6 text-sm text-text-secondary">
          {t('pages.courses.loading')}
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-2xl bg-status-overdue-bg border border-status-overdue-border p-5 space-y-3"
        >
          <p className="text-sm text-status-overdue">{loadError}</p>
          <button
            type="button"
            onClick={() => void coursesQuery.refetch()}
            className="rounded-xl border border-status-overdue-border bg-surface-card px-3.5 py-2 text-xs font-semibold text-status-overdue hover:bg-surface-subtle cursor-pointer"
          >
            {t('pages.courses.retry')}
          </button>
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl bg-surface-card border border-border-subtle p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-brand-50 text-brand-text grid place-items-center">
            {activeTab === 'archived' ? (
              <Archive className="w-6 h-6" />
            ) : (
              <BookOpen className="w-6 h-6" />
            )}
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold">
              {activeTab === 'archived'
                ? t('pages.courses.emptyArchivedTitle')
                : t('pages.courses.emptyTitle')}
            </h2>
            <p className="text-sm text-text-secondary">
              {activeTab === 'archived'
                ? t('pages.courses.emptyArchivedSubtitle')
                : t('pages.courses.emptySubtitle')}
            </p>
          </div>
          {activeTab === 'active' && (
            <button
              type="button"
              disabled={!isOnline}
              title={isOnline ? undefined : t('offline.readOnlyActionHint')}
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('pages.courses.emptyCta')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course) => (
            <article
              key={course.id}
              className="rounded-2xl bg-surface-card border border-border-subtle overflow-hidden shadow-sm flex flex-col"
            >
              <div className="h-2" style={{ backgroundColor: course.color }} />
              <div className="p-5 flex-1 flex flex-col gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold leading-snug text-text-primary">
                      {course.name}
                    </h2>
                    <span
                      className="w-3 h-3 rounded-full shrink-0 mt-1.5"
                      style={{ backgroundColor: course.color }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {course.code && (
                      <span className="inline-flex items-center rounded-lg bg-surface-subtle px-2 py-0.5 text-xs font-mono font-medium text-text-secondary">
                        {course.code}
                      </span>
                    )}
                    {course.period && (
                      <span className="inline-flex items-center rounded-lg bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-text">
                        {course.period}
                      </span>
                    )}
                    {course.archived && (
                      <span className="inline-flex items-center rounded-lg bg-surface-subtle border border-border-subtle px-2 py-0.5 text-xs font-medium text-text-muted">
                        {t('pages.courses.archivedBadge')}
                      </span>
                    )}
                  </div>
                </div>

                {course.professor && (
                  <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <User className="w-3.5 h-3.5 shrink-0 text-text-muted" />
                    <span className="truncate">{course.professor}</span>
                  </p>
                )}

                {course.description && (
                  <p className="text-xs text-text-secondary line-clamp-3 whitespace-pre-line">
                    {course.description}
                  </p>
                )}

                <div className="mt-auto pt-3 border-t border-border-subtle flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={togglingCourseId === course.id || !isOnline}
                    title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                    onClick={() => void handleToggleArchive(course)}
                    aria-label={
                      course.archived
                        ? t('pages.courses.restoreCourseAria', { name: course.name })
                        : t('pages.courses.archiveCourseAria', { name: course.name })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {course.archived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>{t('pages.courses.restore')}</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>{t('pages.courses.archive')}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!isOnline}
                    title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                    onClick={() => openEditModal(course)}
                    aria-label={t('pages.courses.editCourseAria', { name: course.name })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t('pages.courses.edit')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isOnline}
                    title={isOnline ? undefined : t('offline.readOnlyActionHint')}
                    onClick={() => openDeleteModal(course)}
                    aria-label={t('pages.courses.deleteCourseAria', { name: course.name })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-status-overdue-border px-3 py-1.5 text-xs font-semibold text-status-overdue hover:bg-status-overdue-bg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('pages.courses.delete')}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <CourseFormModal
        open={formOpen}
        course={editingCourse}
        submitError={formError}
        isSubmitting={isSubmitting}
        onClose={closeFormModal}
        onSubmit={handleSaveCourse}
      />

      {deletingCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-course-modal-title"
            className="w-full max-w-md rounded-2xl bg-surface-card border border-border-subtle p-6 shadow-xl space-y-4"
          >
            <div>
              <h2 id="delete-course-modal-title" className="text-lg font-bold tracking-tight">
                {t('pages.courses.deleteTitle')}
              </h2>
              <p className="text-sm text-text-secondary mt-1.5">
                {t('pages.courses.deleteMessage', { name: deletingCourse.name })}
              </p>
            </div>

            <fieldset className="space-y-2.5">
              <legend
                data-required="true"
                className="text-sm font-medium text-text-primary after:content-['*'] after:text-status-overdue after:ml-0.5 after:font-semibold"
              >
                {t('pages.courses.deleteStrategyLegend')}
              </legend>

              <label
                htmlFor="delete-strategy-unlink"
                className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                  deleteActivityAction === 'UNLINK'
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-border-subtle bg-surface-card hover:bg-surface-subtle'
                }`}
              >
                <input
                  id="delete-strategy-unlink"
                  type="radio"
                  name="activityAction"
                  value="UNLINK"
                  checked={deleteActivityAction === 'UNLINK'}
                  onChange={() => setDeleteActivityAction('UNLINK')}
                  className="mt-0.5"
                />
                <span>
                  <span className="block text-sm font-semibold text-text-primary">
                    {t('pages.courses.deleteStrategyUnlink')}
                  </span>
                  <span className="block text-xs text-text-secondary mt-0.5">
                    {t('pages.courses.deleteStrategyUnlinkHint')}
                  </span>
                </span>
              </label>

              <label
                htmlFor="delete-strategy-delete"
                className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                  deleteActivityAction === 'DELETE'
                    ? 'border-status-overdue bg-status-overdue-bg'
                    : 'border-border-subtle bg-surface-card hover:bg-surface-subtle'
                }`}
              >
                <input
                  id="delete-strategy-delete"
                  type="radio"
                  name="activityAction"
                  value="DELETE"
                  checked={deleteActivityAction === 'DELETE'}
                  onChange={() => setDeleteActivityAction('DELETE')}
                  className="mt-0.5"
                />
                <span>
                  <span className="block text-sm font-semibold text-text-primary">
                    {t('pages.courses.deleteStrategyDelete')}
                  </span>
                  <span className="block text-xs text-text-secondary mt-0.5">
                    {t('pages.courses.deleteStrategyDeleteHint')}
                  </span>
                </span>
              </label>
            </fieldset>

            {deleteError && (
              <div
                role="alert"
                className="rounded-xl bg-status-overdue-bg border border-status-overdue-border px-3.5 py-2.5 text-sm text-status-overdue"
              >
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-subtle cursor-pointer"
              >
                {t('pages.courses.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
                className="rounded-xl bg-status-overdue hover:opacity-90 disabled:opacity-60 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                {isDeleting ? t('pages.courses.deleting') : t('pages.courses.confirmDelete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
