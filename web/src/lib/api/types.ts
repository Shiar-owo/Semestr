export type ActivityType = 'TAREA' | 'EXAMEN' | 'PROYECTO' | 'EXPOSICION' | 'OTRO';

export type ActivityPriority = 'BAJA' | 'MEDIA' | 'ALTA';

export type ActivityStatus = 'PENDIENTE' | 'COMPLETADA';

export type CourseActivityDeletionAction = 'UNLINK' | 'DELETE';

export type EducationLevel =
  | 'UNIVERSIDAD'
  | 'INSTITUTO'
  | 'MAESTRIA'
  | 'DOCTORADO'
  | 'OTRO';

export type DateFormatPreference =
  | 'WEEKDAY_LONG'
  | 'WEEKDAY_SHORT'
  | 'MEDIUM'
  | 'SHORT'
  | 'ISO';

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
