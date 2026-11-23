import { describe, expect, it } from 'vitest'
import {
  optionGroupSchema,
  productSchema,
  restaurantConfigSchema,
  taxRateSchema,
} from './store-settings.schema'

const product = {
  categoryId: 'c0ffee00-0000-4000-8000-000000000000',
  name: 'Nasi goreng',
  description: '',
  price: 25000,
  sortOrder: '',
  isActive: true,
  isAvailable: true,
}

describe('store settings schemas', () => {
  it('sends an empty sort order as 0 and rejects negatives or decimals', () => {
    expect(productSchema.parse(product).sortOrder).toBe(0)
    for (const sortOrder of ['-1', '1.5', '1000001']) {
      expect(productSchema.safeParse({ ...product, sortOrder }).success).toBe(
        false,
      )
    }
  })

  it('requires a category, a non-blank name and a non-negative price', () => {
    const result = productSchema.safeParse({
      ...product,
      categoryId: '',
      name: '   ',
      price: -1,
    })
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      'categoryId',
      'name',
      'price',
    ])
    // Matches the backend: Rp 0 items are valid and must stay editable.
    expect(productSchema.safeParse({ ...product, price: 0 }).success).toBe(true)
  })

  it('converts the tax rate and limits it to 0-100 with 2 decimals', () => {
    expect(taxRateSchema.parse({ rate: '11.5', effectiveFrom: '' }).rate).toBe(
      11.5,
    )
    for (const rate of ['', '100.01', '11.555', '-1']) {
      expect(taxRateSchema.safeParse({ rate, effectiveFrom: '' }).success).toBe(
        false,
      )
    }
  })

  it('keeps the order expiry within 5 to 120 minutes', () => {
    const config = {
      name: 'Banyu Bening',
      city: 'Salatiga',
      timezone: 'Asia/Jakarta',
      qrBaseUrl: 'https://banyubening.test/menu',
    }
    expect(
      restaurantConfigSchema.parse({ ...config, orderExpiryMinutes: '15' })
        .orderExpiryMinutes,
    ).toBe(15)
    for (const orderExpiryMinutes of ['4', '121', '']) {
      expect(
        restaurantConfigSchema.safeParse({ ...config, orderExpiryMinutes })
          .success,
      ).toBe(false)
    }
    expect(
      restaurantConfigSchema.safeParse({
        ...config,
        qrBaseUrl: 'ftp://banyubening.test',
        orderExpiryMinutes: '15',
      }).success,
    ).toBe(false)
  })

  it('validates chatbotEnabled and chatbotKnowledge length limits', () => {
    const config = {
      name: 'Banyu Bening',
      city: 'Salatiga',
      timezone: 'Asia/Jakarta',
      qrBaseUrl: 'https://banyubening.test/menu',
      orderExpiryMinutes: '15',
    }
    const parsedDefault = restaurantConfigSchema.parse(config)
    expect(parsedDefault.chatbotEnabled).toBe(false)
    expect(parsedDefault.chatbotKnowledge).toBe('')

    const parsedCustom = restaurantConfigSchema.parse({
      ...config,
      chatbotEnabled: true,
      chatbotKnowledge: 'Jam buka 10.00-22.00',
    })
    expect(parsedCustom.chatbotEnabled).toBe(true)
    expect(parsedCustom.chatbotKnowledge).toBe('Jam buka 10.00-22.00')

    const longKnowledge = 'a'.repeat(4001)
    expect(
      restaurantConfigSchema.safeParse({
        ...config,
        chatbotKnowledge: longKnowledge,
      }).success,
    ).toBe(false)
  })

  it('rejects an option group whose minimum exceeds its maximum', () => {
    const result = optionGroupSchema.safeParse({
      name: 'Ukuran',
      minSelections: '3',
      maxSelections: '2',
      sortOrder: '0',
      isActive: true,
    })
    expect(result.error?.issues[0]?.path).toEqual(['minSelections'])
  })
})
