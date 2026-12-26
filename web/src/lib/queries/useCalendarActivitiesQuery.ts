import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { ActivityDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

const CALENDAR_PAGE_SIZE = 100;
const MAX_EXTRA_PAGES = 4;

interface UseCalendarActivitiesQueryOptions {
  from: string | null;
  to: string | null;
  includeArchivedCourses?: boolean;
  enabled?: boolean;
}

export function useCalendarActivitiesQuery({
  from,
  to,
  includeArchivedCourses = false,
  enabled = true,
}: UseCalendarActivitiesQueryOptions) {
  return useQuery<ActivityDto[], Error>({
    queryKey: queryKeys.activitiesCalendar(from ?? '', to ?? '', includeArchivedCourses),
    enabled: enabled && Boolean(from && to),
    queryFn: async () => {
      const firstPage = await apiClient.GET('/activities', {
        params: {
          query: {
            from: from!,
            to: to!,
            include_archived_courses: includeArchivedCourses,
            page: 0,
            size: CALENDAR_PAGE_SIZE,
            sort: 'dueDate,asc',
          },
        },
      });
      if (!firstPage || firstPage.error || !firstPage.data) {
        throw new Error(
          parseApiError(firstPage?.error, 'No se pudieron cargar las actividades del calendario.'),
        );
      }

      const items: ActivityDto[] = [...firstPage.data.content];
      const totalPages = Math.min(firstPage.data.totalPages, MAX_EXTRA_PAGES + 1);

      for (let page = 1; page < totalPages; page += 1) {
        const nextPage = await apiClient.GET('/activities', {
          params: {
            query: {
              from: from!,
              to: to!,
              include_archived_courses: includeArchivedCourses,
              page,
              size: CALENDAR_PAGE_SIZE,
              sort: 'dueDate,asc',
            },
          },
        });
        if (!nextPage || nextPage.error || !nextPage.data) {
          throw new Error(
            parseApiError(nextPage?.error, 'No se pudieron cargar las actividades del calendario.'),
          );
        }
        items.push(...nextPage.data.content);
      }

      return items;
    },
  });
}
