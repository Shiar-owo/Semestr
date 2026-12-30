export type AgendaQueryKeyParams = Record<string, string | number | boolean | undefined>;

export const queryKeys = {
  coursesAll: ['courses'] as const,
  courses: (archived?: boolean) => ['courses', { archived: archived ?? 'all' }] as const,
  courseDetail: (id: string) => ['courses', 'detail', id] as const,
  activitiesAll: ['activities'] as const,
  activitiesToday: (includeArchivedCourses = false) =>
    ['activities', 'today', { includeArchivedCourses }] as const,
  activitiesUpcoming: (from: string, limit = 5, includeArchivedCourses = false) =>
    ['activities', 'upcoming', { from, limit, includeArchivedCourses }] as const,
  activitiesCalendar: (from: string, to: string, includeArchivedCourses: boolean) =>
    ['activities', 'calendar', { from, to, includeArchivedCourses }] as const,
  activitiesAgenda: (query: AgendaQueryKeyParams) => ['activities', 'agenda', query] as const,
  activitiesCompleted: (params: AgendaQueryKeyParams = { page: 0, size: 50 }) =>
    ['activities', 'completed', params] as const,
  activityDetail: (id: string) => ['activities', 'detail', id] as const,
  profile: ['users', 'me'] as const,
};
