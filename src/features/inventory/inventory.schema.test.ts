import { describe, expect, it } from 'vitest'
import {
  ingredientSchema,
  purchaseSchema,
  recipeSchema,
  stockOpnameCountSchema,
  stockOpnameDetailsSchema,
  stockOpnameStartSchema,
} from './inventory.schema'

const ingredient = {
  name: '  Gula pasir ',
  baseUnit: 'gram',
  lowStockThreshold: '0',
  requiresExpiry: false,
  isActive: true,
} as const

const purchase = {
  purchasedOn: '2026-11-19',
  supplierName: '  ',
  referenceNumber: 'INV-1',
  note: '',
  items: [
    { ingredientId: 'milk', quantity: '1000', totalCost: 0, expiresOn: '' },
  ],
}

describe('inventory schemas', () => {
  it('trims the ingredient name and requires a whole minimum stock', () => {
    const parsed = ingredientSchema.parse(ingredient)
    expect(parsed.name).toBe('Gula pasir')
    expect(parsed.lowStockThreshold).toBe(0)
    for (const lowStockThreshold of ['', '-1', '1.5', '9007199254740993']) {
      expect(
        ingredientSchema.safeParse({ ...ingredient, lowStockThreshold })
          .success,
      ).toBe(false)
    }
    expect(
      ingredientSchema.safeParse({ ...ingredient, name: '   ' }).success,
    ).toBe(false)
  })

  it('sends blank purchase text as null and needs quantity of at least 1', () => {
    const parsed = purchaseSchema(() => false).parse(purchase)
    expect(parsed.supplierName).toBeNull()
    expect(parsed.note).toBeNull()
    expect(parsed.items[0]?.quantity).toBe(1000)
    const zero = purchaseSchema(() => false).safeParse({
      ...purchase,
      items: [{ ...purchase.items[0], quantity: '0' }],
    })
    expect(zero.success).toBe(false)
  })

  it('requires an expiry date only for ingredients that track expiry', () => {
    const result = purchaseSchema((id) => id === 'milk').safeParse(purchase)
    expect(result.error?.issues[0]?.path).toEqual(['items', 0, 'expiresOn'])
    const items = [{ ...purchase.items[0], expiresOn: '2026-12-01' }]
    expect(
      purchaseSchema((id) => id === 'milk').safeParse({ ...purchase, items })
        .success,
    ).toBe(true)
  })

  it('allows negative option adjustments but not zero base quantities', () => {
    const parsed = recipeSchema.parse({
      components: [{ ingredientId: 'rice', quantity: '200' }],
      adjustments: [
        { optionChoiceId: 'small', ingredientId: 'rice', quantityDelta: '-50' },
      ],
    })
    expect(parsed.adjustments[0]?.quantityDelta).toBe(-50)
    expect(
      recipeSchema.safeParse({
        components: [{ ingredientId: 'rice', quantity: '0' }],
        adjustments: [],
      }).success,
    ).toBe(false)
  })

  it('needs at least one ingredient only for a selected-scope opname', () => {
    expect(
      stockOpnameStartSchema.safeParse({ scope: 'full', ingredientIds: [] })
        .success,
    ).toBe(true)
    const result = stockOpnameStartSchema.safeParse({
      scope: 'selected',
      ingredientIds: [],
    })
    expect(result.error?.issues[0]?.path).toEqual(['ingredientIds'])
  })

  it('accepts a zero count but not blanks or decimals', () => {
    expect(
      stockOpnameCountSchema.parse({ countedQuantity: '0' }).countedQuantity,
    ).toBe(0)
    for (const countedQuantity of ['', '1.5', '-1']) {
      expect(
        stockOpnameCountSchema.safeParse({ countedQuantity }).success,
      ).toBe(false)
    }
  })

  it('asks a loss for its reason and a gain for its value and expiry', () => {
    const details = {
      reason: '',
      note: '',
      gainTotalCost: 0,
      gainExpiresOn: '',
    } as const
    const paths = (variance: number, requiresExpiry: boolean) =>
      stockOpnameDetailsSchema(variance, requiresExpiry)
        .safeParse(details)
        .error?.issues.map((issue) => issue.path[0])
    expect(paths(-5, true)).toEqual(['reason'])
    expect(paths(5, true)).toEqual(['gainTotalCost', 'gainExpiresOn'])
    expect(paths(5, false)).toEqual(['gainTotalCost'])
  })
})
