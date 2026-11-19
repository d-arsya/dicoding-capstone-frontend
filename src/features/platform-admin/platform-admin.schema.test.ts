import { describe, expect, it } from 'vitest'
import {
  createTenantSchema,
  editTenantOwnerSchema,
  resetOwnerCredentialsSchema,
} from './platform-admin.schema'

const tenant = {
  name: 'Banyu Bening',
  slug: 'banyu-bening',
  hostname: 'banyubening.tumbass.my.id',
  city: 'Salatiga',
  timezone: 'Asia/Jakarta',
  qrBaseUrl: 'https://www.tumbass.my.id/menu',
  orderExpiryMinutes: '15',
  ownerDisplayName: 'Owner Banyu',
  ownerEmail: 'owner@banyubening.test',
  ownerPassword: 'sementara1',
  ownerPin: '1234',
}

const failingFields = (input: Record<string, string>) =>
  createTenantSchema
    .safeParse({ ...tenant, ...input })
    .error?.issues.map((issue) => issue.path[0])

describe('platform admin schemas', () => {
  it('sends the order expiry as a number between 5 and 120 minutes', () => {
    expect(createTenantSchema.parse(tenant).orderExpiryMinutes).toBe(15)
    for (const orderExpiryMinutes of ['4', '121', '', '1.5']) {
      expect(failingFields({ orderExpiryMinutes })).toEqual([
        'orderExpiryMinutes',
      ])
    }
  })

  it('accepts only lowercase kebab-case slugs up to 80 characters', () => {
    for (const slug of ['Banyu', 'banyu--bening', '-banyu', 'a'.repeat(81)]) {
      expect(failingFields({ slug })).toEqual(['slug'])
    }
  })

  it('checks text limits on the trimmed value, as the backend does', () => {
    expect(failingFields({ name: '   ' })).toEqual(['name'])
    expect(failingFields({ name: ` ${'a'.repeat(120)} ` })).toBeUndefined()
    expect(failingFields({ city: 'a'.repeat(121) })).toEqual(['city'])
  })

  it('requires a 4-digit PIN and an 8 to 128 character password', () => {
    expect(
      failingFields({ ownerPin: '12a4', ownerPassword: 'pendek' }),
    ).toEqual(['ownerPassword', 'ownerPin'])
    expect(
      resetOwnerCredentialsSchema.safeParse({
        password: 'a'.repeat(129),
        pin: '12345',
      }).error?.issues.length,
    ).toBe(2)
  })

  it('requires a valid owner email and name', () => {
    expect(
      editTenantOwnerSchema.safeParse({ displayName: '', email: 'owner@' })
        .error?.issues.length,
    ).toBe(2)
  })
})
