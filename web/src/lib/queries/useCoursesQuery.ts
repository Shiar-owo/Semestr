import { useQuery } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { CourseDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

interface UseCoursesQueryOptions {
  archived?: boolean;
  enabled?: boolean;
}

export function useCoursesQuery(options: UseCoursesQueryOptions = {}) {
  const { archived, enabled = true } = options;

  return useQuery<CourseDto[], Error>({
    queryKey: queryKeys.courses(archived),
    enabled,
    queryFn: async () => {
      const result = await apiClient.GET('/courses', {
        params: archived === undefined ? undefined : { query: { archived } },
      });
      if (!result || result.error || !result.data) {
        throw new Error(parseApiError(result?.error, 'No se pudieron cargar tus cursos.'));
      }
      return [...result.data].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    },
  });
}
