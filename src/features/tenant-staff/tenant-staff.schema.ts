import { z } from 'zod'

const displayName = z
  .string()
  .regex(/\S/, 'Nama wajib diisi.')
  .max(120, 'Nama maksimal 120 karakter.')
const email = z.email('Masukkan email yang valid.')
const password = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(128, 'Password maksimal 128 karakter.')
const pin = z.string().regex(/^\d{4}$/, 'PIN harus 4 digit angka.')

export const createStaffSchema = z.object({ displayName, email, password, pin })
export const editStaffSchema = z.object({ displayName, email })
export const resetPasswordSchema = z.object({ password })
export const resetPinSchema = z.object({ pin })

export type CreateStaffValues = z.infer<typeof createStaffSchema>
export type EditStaffValues = z.infer<typeof editStaffSchema>
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
export type ResetPinValues = z.infer<typeof resetPinSchema>
