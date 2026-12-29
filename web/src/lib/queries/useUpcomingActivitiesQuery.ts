import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { PagedActivitiesDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

interface UseUpcomingActivitiesQueryOptions {
  from: string | null;
  limit?: number;
  includeArchivedCourses?: boolean;
  enabled?: boolean;
}

export function useUpcomingActivitiesQuery(options: UseUpcomingActivitiesQueryOptions) {
  const { from, limit = 5, includeArchivedCourses = false, enabled = true } = options;

  return useQuery<PagedActivitiesDto, Error>({
    queryKey: queryKeys.activitiesUpcoming(from ?? '', limit, includeArchivedCourses),
    enabled: enabled && Boolean(from),
    queryFn: async () => {
      const result = await apiClient.GET('/activities', {
        params: {
          query: {
            status: 'PENDIENTE',
            from: from ?? undefined,
            include_archived_courses: includeArchivedCourses,
            sort: 'dueDate,asc',
            page: 0,
            size: limit,
          },
        },
      });
      if (!result || result.error || !result.data) {
        throw new Error(
          parseApiError(result?.error, 'No se pudieron cargar tus próximas actividades.'),
        );
      }
      return result.data;
    },
  });
}
