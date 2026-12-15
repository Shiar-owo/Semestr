import type { ActivityPriority, ActivityStatus, ActivityType } from '@/lib/api/types';

/**
 * Filtros de agenda encapsulados (§8):
 * - R1: filtros de curso, tipo, estado, prioridad, atrasadas, rango calendario y búsqueda q.
 * - R2–R6 (evolución): periodId, programId, projectId y context sin romper llamadas existentes.
 */
export interface AgendaFilters {
  courseId?: string;
  type?: ActivityType;
  status?: ActivityStatus;
  overdue?: boolean;
  priority?: ActivityPriority;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  size?: number;
  sort?: string;
  // Hooks de evolución (R2-R6)
  periodId?: string;
  programId?: string;
  projectId?: string;
  context?: 'ACADEMICO' | 'PERSONAL' | 'LABORAL' | 'SIN_CLASIFICAR';
}

export type AgendaQueryParams = Record<string, string | number | boolean>;
