import { z } from 'zod';

export const courseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre del curso es obligatorio')
    .max(120, 'El nombre del curso no puede superar los 120 caracteres'),
  code: z.string().trim().max(30, 'El código del curso no puede superar los 30 caracteres'),
  professor: z.string().trim().max(120, 'El nombre del profesor no puede superar los 120 caracteres'),
  period: z.string().trim().max(30, 'El período no puede superar los 30 caracteres'),
  description: z
    .string()
    .trim()
    .max(1000, 'La descripción del curso no puede superar los 1000 caracteres'),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'El color debe tener formato hexadecimal #RRGGBB'),
});

export type CourseFormValues = z.infer<typeof courseSchema>;
