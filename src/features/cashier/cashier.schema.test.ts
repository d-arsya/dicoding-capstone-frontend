import { describe, expect, it } from 'vitest'
import type { MenuItem } from '#/lib/api/public-ordering'
import {
  additionalOrderSchema,
  manualQrisSchema,
  proofRejectionSchema,
  shiftCashSchema,
  voidOrderSchema,
} from './cashier.schema'

const menu = {
  id: 'nasi',
  name: 'Nasi goreng',
  optionGroups: [
    {
      id: 'level',
      name: 'Level',
      minSelections: 1,
      maxSelections: 1,
      choices: [
        { id: 'pedas', name: 'Pedas' },
        { id: 'sedang', name: 'Sedang' },
      ],
    },
  ],
} as unknown as MenuItem

const line = { menu, quantity: 1, note: '', optionChoiceIds: ['pedas'] }

describe('cashier schemas', () => {
  it('accepts zero cash but only whole, safe rupiah amounts', () => {
    expect(shiftCashSchema.parse({ amount: 0 }).amount).toBe(0)
    for (const amount of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(shiftCashSchema.safeParse({ amount }).success).toBe(false)
    }
  })

  it('needs a rejection note only for the "other" reason', () => {
    expect(
      proofRejectionSchema.safeParse({
        rejectionCode: 'unreadable',
        rejectionNote: '',
      }).success,
    ).toBe(true)
    const result = proofRejectionSchema.safeParse({
      rejectionCode: 'other',
      rejectionNote: '   ',
    })
    expect(result.error?.issues[0]?.path).toEqual(['rejectionNote'])
  })

  it('confirms manual QRIS only after the verification box is ticked', () => {
    const values = { externalReference: '', verified: false }
    expect(manualQrisSchema.safeParse(values).success).toBe(false)
    expect(
      manualQrisSchema.safeParse({ ...values, verified: true }).success,
    ).toBe(true)
  })

  it('voids only with a written reason and a 4-digit Owner PIN', () => {
    expect(
      voidOrderSchema.safeParse({ reason: 'Salah meja', ownerPin: '1234' })
        .success,
    ).toBe(true)
    const paths = voidOrderSchema
      .safeParse({ reason: '  ', ownerPin: '12a' })
      .error?.issues.map((issue) => issue.path[0])
    expect(paths).toEqual(['reason', 'ownerPin'])
  })

  it('checks additional-order options and backend item limits', () => {
    const parse = (items: unknown[]) =>
      additionalOrderSchema.safeParse({ paymentMethod: 'cash', items })
    expect(parse([line]).success).toBe(true)
    expect(parse([]).error?.issues[0]?.message).toBe(
      'Tambahkan minimal satu menu.',
    )
    expect(parse([{ ...line, optionChoiceIds: [] }]).error?.issues[0]).toEqual(
      expect.objectContaining({
        path: ['items', 0, 'optionChoiceIds'],
        message: 'Pilihan untuk Nasi goreng belum lengkap.',
      }),
    )
    const tooMany = Array.from({ length: 6 }, () => ({ ...line, quantity: 20 }))
    expect(parse(tooMany).error?.issues[0]?.message).toBe(
      'Jumlah total tidak boleh melebihi 100.',
    )
  })
})
