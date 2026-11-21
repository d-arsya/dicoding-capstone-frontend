import { describe, expect, it } from 'vitest'
import type { MenuItem } from '#/lib/api/public-ordering'
import { cartItemSchema, checkoutSchema } from './customer-ordering.schema'

const item = {
  id: 'es-teh',
  name: 'Es teh',
  optionGroups: [
    {
      id: 'gula',
      name: 'Gula',
      minSelections: 1,
      maxSelections: 1,
      choices: [
        { id: 'manis', name: 'Manis' },
        { id: 'tawar', name: 'Tawar' },
      ],
    },
    {
      id: 'topping',
      name: 'Topping',
      minSelections: 0,
      maxSelections: 2,
      choices: [
        { id: 'jeli', name: 'Jeli' },
        { id: 'boba', name: 'Boba' },
        { id: 'selasih', name: 'Selasih' },
      ],
    },
  ],
} as unknown as MenuItem

describe('customer ordering schemas', () => {
  const checkout = { customerName: '', paymentMethod: 'cash' as const }

  it('accepts local and international phones and sends them trimmed', () => {
    for (const phone of [
      '0812 3456 7890',
      '+62 (812) 3456-7890',
      '0062 812 3456 7890',
    ]) {
      const result = checkoutSchema.safeParse({
        ...checkout,
        customerPhone: ` ${phone} `,
      })
      expect(result.success, phone).toBe(true)
    }
    expect(
      checkoutSchema.parse({ ...checkout, customerPhone: ' 081234567890 ' })
        .customerPhone,
    ).toBe('081234567890')
  })

  it('rejects phones the backend cannot normalize to E.164', () => {
    for (const phone of ['', '0812', '0000 0000', '+0812345678', '((((((((']) {
      const result = checkoutSchema.safeParse({
        ...checkout,
        customerPhone: phone,
      })
      expect(result.error?.issues[0]).toMatchObject({
        path: ['customerPhone'],
        message: 'Masukkan nomor telepon yang dapat dihubungi.',
      })
    }
  })

  it('limits the optional name to 120 characters', () => {
    const parse = (customerName: string) =>
      checkoutSchema.safeParse({
        ...checkout,
        customerName,
        customerPhone: '081234567890',
      }).success
    expect(parse('')).toBe(true)
    expect(parse('a'.repeat(121))).toBe(false)
  })

  it('blocks a cart line until every option group is within its limits', () => {
    const schema = cartItemSchema(item)
    const line = { note: '', quantity: 1 }
    expect(
      schema.safeParse({ ...line, optionChoiceIds: [] }).error?.issues[0],
    ).toMatchObject({
      path: ['optionChoiceIds'],
      message: 'Gula membutuhkan 1–1 pilihan.',
    })
    expect(
      schema.safeParse({
        ...line,
        optionChoiceIds: ['manis', 'jeli', 'boba', 'selasih'],
      }).error?.issues[0]?.message,
    ).toBe('Topping membutuhkan 0–2 pilihan.')
    expect(
      schema.safeParse({ ...line, optionChoiceIds: ['tawar', 'boba'] }).success,
    ).toBe(true)
    expect(
      schema.safeParse({
        ...line,
        note: 'x'.repeat(201),
        optionChoiceIds: ['manis'],
      }).error?.issues[0]?.path,
    ).toEqual(['note'])
  })
})
