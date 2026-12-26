import { z } from 'zod';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME_LOCAL_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export const activitySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'El título de la actividad es obligatorio')
      .max(200, 'El título no puede superar los 200 caracteres'),
    allDay: z.boolean(),
    dueDateLocal: z.string(),
    dueDateOnly: z.string(),
    endDateLocal: z.string(),
    courseId: z.string(),
    type: z.enum(['TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO']),
    priority: z.enum(['BAJA', 'MEDIA', 'ALTA']),
    remindBeforeMinutes: z.string(),
    description: z.string().max(5000, 'La descripción no puede superar los 5000 caracteres'),
  })
  .superRefine((data, ctx) => {
    if (data.allDay) {
      const dateOnly = data.dueDateOnly.trim();
      if (!dateOnly) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dueDateOnly'],
          message: 'La fecha de entrega es obligatoria',
        });
      } else if (!DATE_ONLY_REGEX.test(dateOnly)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dueDateOnly'],
          message: 'Ingresa una fecha válida',
        });
      }
      return;
    }

    const dueLocal = data.dueDateLocal.trim();
    if (!dueLocal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dueDateLocal'],
        message: 'La fecha de entrega es obligatoria',
      });
      return;
    }
    if (!DATE_TIME_LOCAL_REGEX.test(dueLocal)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dueDateLocal'],
        message: 'Ingresa una fecha y hora válida',
      });
      return;
    }

    const endLocal = data.endDateLocal.trim();
    if (endLocal) {
      if (!DATE_TIME_LOCAL_REGEX.test(endLocal)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['endDateLocal'],
          message: 'Ingresa una fecha y hora de fin válida',
        });
        return;
      }
      if (endLocal < dueLocal) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['endDateLocal'],
          message: 'La fecha de fin debe ser igual o posterior a la fecha de entrega',
        });
      }
    }
  });

export type ActivityFormValues = z.infer<typeof activitySchema>;
