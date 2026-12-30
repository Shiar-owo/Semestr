import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { ActivityPriority, ActivityStatus, ActivityType } from '@/lib/api/types';
import type { AgendaFilters, AgendaQueryParams } from './types';

const FILTER_KEYS: (keyof AgendaFilters)[] = [
  'courseId',
  'type',
  'status',
  'overdue',
  'priority',
  'from',
  'to',
  'q',
  'page',
  'size',
  'sort',
  'periodId',
  'programId',
  'projectId',
  'context',
];

const API_PARAM_MAP: Record<keyof AgendaFilters, string> = {
  courseId: 'course_id',
  type: 'type',
  status: 'status',
  overdue: 'overdue',
  priority: 'priority',
  from: 'from',
  to: 'to',
  q: 'q',
  page: 'page',
  size: 'size',
  sort: 'sort',
  periodId: 'period_id',
  programId: 'program_id',
  projectId: 'project_id',
  context: 'context',
};

function parseSearchParams(searchParams: URLSearchParams): AgendaFilters {
  const filters: AgendaFilters = {};

  const courseId = searchParams.get('courseId');
  if (courseId) filters.courseId = courseId;

  const type = searchParams.get('type') as ActivityType | null;
  if (type) filters.type = type;

  const status = searchParams.get('status') as ActivityStatus | null;
  if (status) filters.status = status;

  const overdue = searchParams.get('overdue');
  if (overdue === 'true') filters.overdue = true;
  if (overdue === 'false') filters.overdue = false;

  const priority = searchParams.get('priority') as ActivityPriority | null;
  if (priority) filters.priority = priority;

  const from = searchParams.get('from');
  if (from) filters.from = from;

  const to = searchParams.get('to');
  if (to) filters.to = to;

  const q = searchParams.get('q');
  if (q) filters.q = q;

  const page = searchParams.get('page');
  if (page !== null && page !== '' && !Number.isNaN(Number(page))) {
    filters.page = Number(page);
  }

  const size = searchParams.get('size');
  if (size !== null && size !== '' && !Number.isNaN(Number(size))) {
    filters.size = Number(size);
  }

  const sort = searchParams.get('sort');
  if (sort) filters.sort = sort;

  const periodId = searchParams.get('periodId');
  if (periodId) filters.periodId = periodId;

  const programId = searchParams.get('programId');
  if (programId) filters.programId = programId;

  const projectId = searchParams.get('projectId');
  if (projectId) filters.projectId = projectId;

  const context = searchParams.get('context') as AgendaFilters['context'] | null;
  if (context) filters.context = context;

  return filters;
}

/**
 * Serializa los filtros omitiendo campos vacíos o indefinidos.
 * Garantiza que sin parámetro no se envíe filtro a GET /api/v1/activities (§8).
 */
export function buildAgendaQueryParams(filters: AgendaFilters): AgendaQueryParams {
  const query: AgendaQueryParams = {};

  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value === undefined || value === null || value === '') {
      continue;
    }
    query[API_PARAM_MAP[key]] = value;
  }

  return query;
}

export function useAgendaFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseSearchParams(searchParams), [searchParams]);

  const setFilters = useCallback(
    (patch: Partial<AgendaFilters>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch) as [
          keyof AgendaFilters,
          AgendaFilters[keyof AgendaFilters],
        ][]) {
          if (value === undefined || value === null || value === '') {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        }
        return next;
      });
    },
    [setSearchParams],
  );

  const setFilter = useCallback(
    <K extends keyof AgendaFilters>(key: K, value: AgendaFilters[K] | undefined) => {
      setFilters({ [key]: value } as Partial<AgendaFilters>);
    },
    [setFilters],
  );

  const resetFilters = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const key of FILTER_KEYS) {
        next.delete(key);
      }
      return next;
    });
  }, [setSearchParams]);

  const activeFilterCount = useMemo(() => {
    const ignored = new Set<keyof AgendaFilters>(['page', 'size', 'sort']);
    return FILTER_KEYS.filter((key) => {
      if (ignored.has(key)) return false;
      const value = filters[key];
      return value !== undefined && value !== null && value !== '';
    }).length;
  }, [filters]);

  const toQueryParams = useCallback(() => buildAgendaQueryParams(filters), [filters]);

  return {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    activeFilterCount,
    toQueryParams,
  };
}
