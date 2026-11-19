import { describe, expect, it } from 'vitest'
import { createStaffSchema, editStaffSchema } from './tenant-staff.schema'

const valid = {
  displayName: 'Sari',
  email: 'sari@banyubening.test',
  password: 'rahasia12',
  pin: '1234',
}

describe('tenant staff schemas', () => {
  it('accepts a complete new account', () => {
    expect(createStaffSchema.safeParse(valid).success).toBe(true)
  })

  it('requires a 4-digit PIN and an 8 to 128 character password', () => {
    for (const pin of ['123', '12345', '12a4']) {
      expect(createStaffSchema.safeParse({ ...valid, pin }).success).toBe(false)
    }
    expect(
      createStaffSchema.safeParse({ ...valid, password: 'pendek' }).success,
    ).toBe(false)
    expect(
      createStaffSchema.safeParse({ ...valid, password: 'x'.repeat(129) })
        .success,
    ).toBe(false)
  })

  it('rejects a blank or over-long name', () => {
    expect(
      editStaffSchema.safeParse({ displayName: '   ', email: valid.email })
        .success,
    ).toBe(false)
    expect(
      editStaffSchema.safeParse({
        displayName: 'a'.repeat(121),
        email: valid.email,
      }).success,
    ).toBe(false)
  })
})
