import { z } from 'zod';

export const activitySchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'El título de la actividad es obligatorio')
    .max(200, 'El título no puede superar los 200 caracteres'),
  dueDateLocal: z
    .string()
    .trim()
    .min(1, 'La fecha de entrega es obligatoria')
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Ingresa una fecha y hora válida'),
  courseId: z.string(),
  type: z.enum(['TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO']),
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA']),
  remindBeforeMinutes: z.string(),
  description: z.string().max(5000, 'La descripción no puede superar los 5000 caracteres'),
});

export type ActivityFormValues = z.infer<typeof activitySchema>;
