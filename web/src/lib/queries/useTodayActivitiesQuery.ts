import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { TodayActivitiesResponseDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

interface UseTodayActivitiesQueryOptions {
  includeArchivedCourses?: boolean;
  enabled?: boolean;
}

export function useTodayActivitiesQuery(options: UseTodayActivitiesQueryOptions = {}) {
  const { includeArchivedCourses = false, enabled = true } = options;

  return useQuery<TodayActivitiesResponseDto, Error>({
    queryKey: queryKeys.activitiesToday(includeArchivedCourses),
    enabled,
    queryFn: async () => {
      const result = await apiClient.GET('/activities/today', {
        params: {
          query: {
            include_archived_courses: includeArchivedCourses,
          },
        },
      });
      if (!result || result.error || !result.data) {
        throw new Error(parseApiError(result?.error, 'No se pudo cargar tu vista de hoy.'));
      }
      return result.data;
    },
  });
}
