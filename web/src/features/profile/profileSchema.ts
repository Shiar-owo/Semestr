import { z } from 'zod';

export const EDUCATION_LEVEL_VALUES = [
  'UNIVERSIDAD',
  'INSTITUTO',
  'MAESTRIA',
  'DOCTORADO',
  'OTRO',
] as const;

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(100, 'El nombre no puede superar los 100 caracteres'),
  timezone: z.string().trim().min(1, 'Selecciona una zona horaria'),
  educationLevel: z.union([z.literal(''), z.enum(EDUCATION_LEVEL_VALUES)]),
  defaultReminderMinutes: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+$/.test(value), {
      message: 'Selecciona un recordatorio válido',
    }),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
