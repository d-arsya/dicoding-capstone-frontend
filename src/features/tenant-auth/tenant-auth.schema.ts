import { z } from 'zod'
import { sanitizeTenantRedirect } from '#/lib/auth/tenant-route-guards'

export const loginSchema = z.object({
  email: z.email('Masukkan email yang valid.'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter.'),
})

export const loginSearchSchema = z.object({
  redirect: z
    .unknown()
    .optional()
    .transform(sanitizeTenantRedirect)
    .catch('/app'),
  changed: z
    .union([z.literal(true), z.literal('true')])
    .transform(() => true as const)
    .optional()
    .catch(undefined),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8, 'Kata sandi minimal 8 karakter.'),
    newPassword: z.string().min(8, 'Kata sandi baru minimal 8 karakter.'),
    confirmation: z.string(),
  })
  .refine((value) => value.confirmation === value.newPassword, {
    path: ['confirmation'],
    message: 'Konfirmasi kata sandi tidak sama.',
  })

export type LoginValues = z.infer<typeof loginSchema>
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>
