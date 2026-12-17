import { describe, expect, it } from 'vitest'
import {
  changePasswordSchema,
  loginSchema,
  loginSearchSchema,
} from './tenant-auth.schema'

describe('tenant auth schemas', () => {
  it('parses login search params with defaults when empty or undefined', () => {
    expect(loginSearchSchema.parse({})).toEqual({
      redirect: '/app',
      changed: undefined,
    })
    expect(loginSearchSchema.parse({ redirect: undefined })).toEqual({
      redirect: '/app',
      changed: undefined,
    })
    expect(loginSearchSchema.parse({ redirect: '/dashboard' })).toEqual({
      redirect: '/dashboard',
      changed: undefined,
    })
    expect(loginSearchSchema.parse({ redirect: 'https://evil.com' })).toEqual({
      redirect: '/app',
      changed: undefined,
    })
    expect(loginSearchSchema.parse({ changed: 'true' })).toEqual({
      redirect: '/app',
      changed: true,
    })
  })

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
    expect(
      loginSchema.safeParse({
        email: 'ADMIN@BANYUBENING.TEST',
        password: 'password',
      }).success,
    ).toBe(true)
  })
})
