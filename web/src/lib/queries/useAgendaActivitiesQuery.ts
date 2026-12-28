import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { PagedActivitiesDto } from '@/lib/api/schema';
import { queryKeys, type AgendaQueryKeyParams } from './queryKeys';

interface UseAgendaActivitiesQueryOptions {
  query: AgendaQueryKeyParams;
  enabled?: boolean;
}

export function useAgendaActivitiesQuery({
  query,
  enabled = true,
}: UseAgendaActivitiesQueryOptions) {
  return useQuery<PagedActivitiesDto, Error>({
    queryKey: queryKeys.activitiesAgenda(query),
    enabled,
    queryFn: async () => {
      const result = await apiClient.GET('/activities', {
        params: {
          query: query as Record<string, string | number | boolean>,
        },
      });
      if (!result || result.error || !result.data) {
        throw new Error(
          parseApiError(result?.error, 'No se pudieron cargar tus actividades. Inténtalo nuevamente.'),
        );
      }
      return result.data;
    },
  });
}
