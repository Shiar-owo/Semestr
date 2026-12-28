/**
 * Contrato OpenAPI tipado para Semestr (/api/v1).
 * Regenerar contra el backend en ejecución con:
 *   npm run api:generate
 * (http://localhost:8080/v3/api-docs)
 */
import type {
  ActivityPriority,
  ActivityStatus,
  ActivityType,
  ApiErrorResponse,
  CourseActivityDeletionAction,
  DateFormatPreference,
  EducationLevel,
} from './types';

export interface RegisterRequestDto {
  name: string;
  email: string;
  password: string;
  termsAccepted: boolean;
  minimumAgeConfirmed: boolean;
}

export interface RegisterResponseDto {
  id: string;
  name: string;
  email: string;
  timezone: string;
  dateFormat?: DateFormatPreference;
  educationLevel?: EducationLevel | null;
  defaultReminderMinutes?: number | null;
  createdAt: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface RefreshTokenRequestDto {
  refreshToken: string;
}

export interface LogoutRequestDto {
  refreshToken: string;
}

export interface AuthSessionResponseDto {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  refreshToken: string;
  user: UserProfileDto;
}

export interface UserProfileDto {
  id: string;
  name: string;
  email: string;
  timezone: string;
  dateFormat?: DateFormatPreference;
  educationLevel?: EducationLevel | null;
  defaultReminderMinutes?: number | null;
  hasCalendarToken?: boolean;
}

export interface CalendarTokenResponseDto {
  token: string;
  feedPath: string;
  generatedAt: string;
}

export interface UpdateUserProfileRequestDto {
  name?: string;
  timezone?: string;
  dateFormat?: DateFormatPreference;
  educationLevel?: EducationLevel | null;
  defaultReminderMinutes?: number | null;
}

export interface CourseDto {
  id: string;
  name: string;
  code?: string | null;
  professor?: string | null;
  period?: string | null;
  description?: string | null;
  color: string;
  archived: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCourseRequestDto {
  id?: string;
  name: string;
  code?: string | null;
  professor?: string | null;
  period?: string | null;
  description?: string | null;
  color?: string | null;
}

export interface UpdateCourseRequestDto {
  name?: string;
  code?: string | null;
  professor?: string | null;
  period?: string | null;
  description?: string | null;
  color?: string;
  archived?: boolean;
}

export interface ActivityDto {
  id: string;
  courseId?: string | null;
  title: string;
  description?: string | null;
  type: ActivityType;
  dueDate: string;
  endDate?: string | null;
  allDay: boolean;
  priority: ActivityPriority;
  status: ActivityStatus | string;
  overdue?: boolean;
  completedAt?: string | null;
  remindBeforeMinutes?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateActivityRequestDto {
  id?: string;
  courseId?: string | null;
  title: string;
  description?: string | null;
  type?: ActivityType;
  dueDate: string;
  endDate?: string | null;
  allDay?: boolean;
  priority?: ActivityPriority;
  remindBeforeMinutes?: number | null;
}

export interface UpdateActivityRequestDto {
  courseId?: string | null;
  title?: string;
  description?: string | null;
  type?: ActivityType;
  dueDate?: string;
  endDate?: string | null;
  allDay?: boolean;
  priority?: ActivityPriority;
  remindBeforeMinutes?: number | null;
}

export interface PagedActivitiesDto {
  content: ActivityDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ActivityTodaySummaryDto {
  pendingCount: number;
  todayCount: number;
  overdueCount: number;
  completedThisWeekCount: number;
}

export interface TodayActivitiesResponseDto {
  timezone: string;
  date: string;
  weekStart: string;
  weekEnd: string;
  summary: ActivityTodaySummaryDto;
  overdue: ActivityDto[];
  today: ActivityDto[];
}

export interface paths {
  '/auth/register': {
    post: {
      requestBody: {
        content: {
          'application/json': RegisterRequestDto;
        };
      };
      responses: {
        201: { content: { 'application/json': RegisterResponseDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        409: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/auth/login': {
    post: {
      requestBody: {
        content: {
          'application/json': LoginRequestDto;
        };
      };
      responses: {
        200: { content: { 'application/json': AuthSessionResponseDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        429: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/auth/refresh': {
    post: {
      requestBody: {
        content: {
          'application/json': RefreshTokenRequestDto;
        };
      };
      responses: {
        200: { content: { 'application/json': AuthSessionResponseDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/auth/logout': {
    post: {
      requestBody: {
        content: {
          'application/json': LogoutRequestDto;
        };
      };
      responses: {
        204: { content?: never };
        400: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/users/me': {
    get: {
      responses: {
        200: { content: { 'application/json': UserProfileDto } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    patch: {
      requestBody: {
        content: {
          'application/json': UpdateUserProfileRequestDto;
        };
      };
      responses: {
        200: { content: { 'application/json': UserProfileDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/users/me/calendar-token': {
    post: {
      responses: {
        200: { content: { 'application/json': CalendarTokenResponseDto } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    delete: {
      responses: {
        204: { content?: never };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/courses': {
    get: {
      parameters: {
        query?: {
          archived?: boolean;
          period_id?: string;
          program_id?: string;
        };
      };
      responses: {
        200: { content: { 'application/json': CourseDto[] } };
        401: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    post: {
      requestBody: {
        content: {
          'application/json': CreateCourseRequestDto;
        };
      };
      responses: {
        201: { content: { 'application/json': CourseDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        409: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/courses/{id}': {
    get: {
      parameters: {
        path: {
          id: string;
        };
      };
      responses: {
        200: { content: { 'application/json': CourseDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    patch: {
      parameters: {
        path: {
          id: string;
        };
      };
      requestBody: {
        content: {
          'application/json': UpdateCourseRequestDto;
        };
      };
      responses: {
        200: { content: { 'application/json': CourseDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    delete: {
      parameters: {
        path: {
          id: string;
        };
        query?: {
          activityAction?: CourseActivityDeletionAction;
        };
      };
      responses: {
        204: { content?: never };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/activities': {
    get: {
      parameters: {
        query?: {
          status?: ActivityStatus;
          overdue?: boolean;
          course_id?: string;
          type?: ActivityType;
          priority?: ActivityPriority;
          from?: string;
          to?: string;
          q?: string;
          include_archived_courses?: boolean;
          page?: number;
          size?: number;
          sort?: string;
          period_id?: string;
          program_id?: string;
          project_id?: string;
          context?: string;
        };
      };
      responses: {
        200: { content: { 'application/json': PagedActivitiesDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    post: {
      requestBody: {
        content: {
          'application/json': CreateActivityRequestDto;
        };
      };
      responses: {
        201: { content: { 'application/json': ActivityDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
        409: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/activities/today': {
    get: {
      parameters: {
        query?: {
          include_archived_courses?: boolean;
        };
      };
      responses: {
        200: { content: { 'application/json': TodayActivitiesResponseDto } };
        401: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/activities/{id}': {
    get: {
      parameters: {
        path: {
          id: string;
        };
      };
      responses: {
        200: { content: { 'application/json': ActivityDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    patch: {
      parameters: {
        path: {
          id: string;
        };
      };
      requestBody: {
        content: {
          'application/json': UpdateActivityRequestDto;
        };
      };
      responses: {
        200: { content: { 'application/json': ActivityDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
    delete: {
      parameters: {
        path: {
          id: string;
        };
      };
      responses: {
        204: { content?: never };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/activities/{id}/complete': {
    post: {
      parameters: {
        path: {
          id: string;
        };
      };
      responses: {
        200: { content: { 'application/json': ActivityDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
  '/activities/{id}/reopen': {
    post: {
      parameters: {
        path: {
          id: string;
        };
      };
      responses: {
        200: { content: { 'application/json': ActivityDto } };
        400: { content: { 'application/json': ApiErrorResponse } };
        401: { content: { 'application/json': ApiErrorResponse } };
        404: { content: { 'application/json': ApiErrorResponse } };
      };
    };
  };
}
