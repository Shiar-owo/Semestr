export const queryKeys = {
  coursesAll: ['courses'] as const,
  courses: (archived?: boolean) => ['courses', { archived: archived ?? 'all' }] as const,
  activitiesAll: ['activities'] as const,
  activitiesToday: (includeArchivedCourses = false) =>
    ['activities', 'today', { includeArchivedCourses }] as const,
  activitiesCalendar: (from: string, to: string, includeArchivedCourses: boolean) =>
    ['activities', 'calendar', { from, to, includeArchivedCourses }] as const,
};
