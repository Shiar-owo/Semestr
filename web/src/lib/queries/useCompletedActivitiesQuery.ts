import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { PagedActivitiesDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

interface UseCompletedActivitiesQueryOptions {
  page?: number;
  size?: number;
  enabled?: boolean;
}

export function useCompletedActivitiesQuery(options: UseCompletedActivitiesQueryOptions = {}) {
  const { page = 0, size = 50, enabled = true } = options;

  return useQuery<PagedActivitiesDto, Error>({
    queryKey: queryKeys.activitiesCompleted(page, size),
    enabled,
    queryFn: async () => {
      const result = await apiClient.GET('/activities', {
        params: { query: { status: 'COMPLETADA', page, size } },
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
