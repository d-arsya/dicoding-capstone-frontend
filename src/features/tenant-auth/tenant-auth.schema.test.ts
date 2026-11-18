import { describe, expect, it } from 'vitest'
import { changePasswordSchema, loginSchema } from './tenant-auth.schema'

describe('tenant auth schemas', () => {
  it('rejects a mismatched password confirmation on that field', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'sementara1',
      newPassword: 'rahasiaBaru1',
      confirmation: 'rahasiaBaru2',
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]).toMatchObject({
      path: ['confirmation'],
      message: 'Konfirmasi kata sandi tidak sama.',
    })
  })

  it('requires a valid email and an 8-character password to log in', () => {
    expect(
      loginSchema.safeParse({ email: 'admin@banyubening', password: 'x' })
        .success,
    ).toBe(false)
    expect(
      loginSchema.safeParse({
        email: 'admin@banyubening.test',
        password: 'password',
      }).success,
    ).toBe(true)
  })
})
