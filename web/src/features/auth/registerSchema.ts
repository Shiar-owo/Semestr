import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre es obligatorio')
      .max(100, 'El nombre no puede superar los 100 caracteres'),
    email: z
      .string()
      .trim()
      .min(1, 'El correo es obligatorio')
      .email('Ingresa un correo electrónico válido')
      .max(150, 'El correo no puede superar los 150 caracteres'),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(72, 'La contraseña no puede superar los 72 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
    termsAccepted: z.boolean().refine((value) => value === true, {
      message: 'Debes aceptar los términos de uso y la política de privacidad',
    }),
    minimumAgeConfirmed: z.boolean().refine((value) => value === true, {
      message: 'Debes confirmar que tienes al menos 18 años',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden',
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
