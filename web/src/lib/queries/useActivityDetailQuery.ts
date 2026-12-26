import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type {
  ActivityDto,
  PagedActivitiesDto,
  TodayActivitiesResponseDto,
} from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

export class ActivityNotFoundError extends Error {
  constructor(message = 'Actividad no encontrada') {
    super(message);
    this.name = 'ActivityNotFoundError';
  }
}

function findActivityInCachedData(data: unknown, id: string): ActivityDto | undefined {
  if (!data || typeof data !== 'object') {
    return undefined;
  }
  if (Array.isArray(data)) {
    return (data as ActivityDto[]).find((item) => item && typeof item === 'object' && item.id === id);
  }
  if ('content' in data && Array.isArray((data as PagedActivitiesDto).content)) {
    return (data as PagedActivitiesDto).content.find((item) => item.id === id);
  }
  if ('overdue' in data && 'today' in data) {
    const todayData = data as TodayActivitiesResponseDto;
    return (
      todayData.overdue.find((item) => item.id === id) ??
      todayData.today.find((item) => item.id === id)
    );
  }
  if ('id' in data && (data as ActivityDto).id === id && 'title' in data) {
    return data as ActivityDto;
  }
  return undefined;
}

function findCachedActivity(queryClient: QueryClient, id: string): ActivityDto | undefined {
  const entries = queryClient.getQueriesData<unknown>({ queryKey: queryKeys.activitiesAll });
  for (const [, cached] of entries) {
    const found = findActivityInCachedData(cached, id);
    if (found) {
      return found;
    }
  }
  return undefined;
}

export function useActivityDetailQuery(id: string | undefined) {
  const queryClient = useQueryClient();

  return useQuery<ActivityDto, Error>({
    queryKey: queryKeys.activityDetail(id ?? ''),
    enabled: Boolean(id),
    retry: (failureCount, error) => !(error instanceof ActivityNotFoundError) && failureCount < 1,
    placeholderData: () => (id ? findCachedActivity(queryClient, id) : undefined),
    queryFn: async () => {
      const result = await apiClient.GET('/activities/{id}', {
        params: { path: { id: id! } },
      });
      if (result.response.status === 404) {
        throw new ActivityNotFoundError();
      }
      if (result.error || !result.data) {
        throw new Error(
          parseApiError(result.error, 'No se pudo cargar el detalle de la actividad.'),
        );
      }
      return result.data;
    },
  });
}
