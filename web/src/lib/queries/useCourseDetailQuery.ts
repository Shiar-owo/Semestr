import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiClient, parseApiError } from '@/lib/api/client';
import type { CourseDto } from '@/lib/api/schema';
import { queryKeys } from './queryKeys';

function findCachedCourse(queryClient: QueryClient, courseId: string): CourseDto | undefined {
  const entries = queryClient.getQueriesData<unknown>({ queryKey: queryKeys.coursesAll });
  for (const [, cached] of entries) {
    if (Array.isArray(cached)) {
      const found = (cached as CourseDto[]).find(
        (item) => item && typeof item === 'object' && item.id === courseId,
      );
      if (found) {
        return found;
      }
    } else if (
      cached &&
      typeof cached === 'object' &&
      'id' in cached &&
      (cached as CourseDto).id === courseId &&
      'name' in cached
    ) {
      return cached as CourseDto;
    }
  }
  return undefined;
}

export function useCourseDetailQuery(courseId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useQuery<CourseDto, Error>({
    queryKey: queryKeys.courseDetail(courseId ?? ''),
    enabled: Boolean(courseId),
    placeholderData: () => (courseId ? findCachedCourse(queryClient, courseId) : undefined),
    queryFn: async () => {
      const result = await apiClient.GET('/courses/{id}', {
        params: { path: { id: courseId! } },
      });
      if (result.error || !result.data) {
        throw new Error(parseApiError(result.error, 'No se pudo cargar el curso.'));
      }
      return result.data;
    },
  });
}
