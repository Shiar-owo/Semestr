import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { PagedActivitiesDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

interface UseCompletedActivitiesQueryOptions {
  q?: string;
  courseId?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  size?: number;
  enabled?: boolean;
}

export function useCompletedActivitiesQuery(options: UseCompletedActivitiesQueryOptions = {}) {
  const {
    q,
    courseId,
    from,
    to,
    sort = 'completedAt,desc',
    page = 0,
    size = 50,
    enabled = true,
  } = options;

  const trimmedQ = q?.trim();
  const queryParams = {
    status: 'COMPLETADA' as const,
    page,
    size,
    sort,
    ...(trimmedQ ? { q: trimmedQ } : {}),
    ...(courseId ? { course_id: courseId } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  return useQuery<PagedActivitiesDto, Error>({
    queryKey: queryKeys.activitiesCompleted(queryParams),
    enabled,
    queryFn: async () => {
      const result = await apiClient.GET('/activities', {
        params: { query: queryParams },
      });
      if (!result || result.error || !result.data) {
        throw new Error(
          parseApiError(result?.error, 'No se pudieron cargar las actividades completadas.'),
        );
      }
      return result.data;
    },
  });
}
