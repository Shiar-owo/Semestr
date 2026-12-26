import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { UserProfileDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

export function useProfileQuery(enabled = true) {
  return useQuery<UserProfileDto, Error>({
    queryKey: queryKeys.profile,
    enabled,
    queryFn: async () => {
      const result = await apiClient.GET('/users/me');
      if (!result || result.error || !result.data) {
        throw new Error(
          parseApiError(result?.error, 'No se pudo cargar tu perfil. Inténtalo nuevamente.'),
        );
      }
      return result.data;
    },
  });
}
