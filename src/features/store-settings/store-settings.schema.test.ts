import { describe, expect, it } from 'vitest'
import {
  optionGroupSchema,
  productSchema,
  restaurantConfigSchema,
  restaurantInfoFormValues,
  restaurantInfoSchema,
  taxRateSchema,
} from './store-settings.schema'
import type { RestaurantInfoFormValues } from './store-settings.schema'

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

describe('restaurant info schema', () => {
  const unset = { mode: 'unset' as const, sessions: [] }
  const info = (
    overrides: Partial<RestaurantInfoFormValues> = {},
  ): RestaurantInfoFormValues => ({
    days: Array.from({ length: 7 }, () => ({ ...unset })),
    closures: [],
    wifiSsid: '',
    wifiPassword: '',
    wifiPasswordHidden: false,
    reservationAccepted: 'unknown',
    reservationContact: '',
    reservationNote: '',
    halalStatus: 'unknown',
    takeawayAvailable: 'unknown',
    outsideFoodAllowed: 'unknown',
    policyNote: '',
    facilities: [],
    facilityNote: '',
    ...overrides,
  })
  const withDays = (
    days: Record<number, RestaurantInfoFormValues['days'][number]>,
  ) =>
    info({
      days: Array.from(
        { length: 7 },
        (_, index) => days[index] ?? { ...unset },
      ),
    })
  const paths = (values: RestaurantInfoFormValues) =>
    restaurantInfoSchema
      .safeParse(values)
      .error?.issues.map((issue) => issue.path.join('.')) ?? []

  it('builds the API body: unset days are omitted, closed days are empty', () => {
    const body = restaurantInfoSchema.parse(
      info({
        days: [
          { mode: 'open', sessions: [{ open: '10:00', close: '22:00' }] },
          { mode: 'closed', sessions: [] },
          ...Array.from({ length: 5 }, () => ({ ...unset })),
        ],
        wifiSsid: 'Resto-Guest',
        reservationAccepted: 'yes',
        outsideFoodAllowed: 'no',
        facilities: ['parking'],
      }),
    )

    expect(body.weeklyHours).toEqual({
      mon: [{ open: '10:00', close: '22:00' }],
      tue: [],
    })
    expect(body).toMatchObject({
      wifiSsid: 'Resto-Guest',
      wifiPassword: null,
      reservationAccepted: true,
      takeawayAvailable: null,
      outsideFoodAllowed: false,
      reservationContact: null,
    })
  })

  it('round-trips API data back into form values', () => {
    const values = restaurantInfoFormValues({
      weeklyHours: { sat: [{ open: '16:00', close: '02:00' }], sun: [] },
      closures: [{ date: '2026-12-25', note: 'Natal' }],
      wifiSsid: null,
      wifiPassword: null,
      wifiPasswordHidden: true,
      reservationAccepted: false,
      reservationContact: null,
      reservationNote: '',
      halalStatus: 'yes',
      takeawayAvailable: true,
      outsideFoodAllowed: null,
      policyNote: '',
      facilities: ['toilet'],
      facilityNote: '',
      updatedAt: null,
    })

    expect(values.days[5]).toEqual({
      mode: 'open',
      sessions: [{ open: '16:00', close: '02:00' }],
    })
    expect(values.days[6]).toEqual({ mode: 'closed', sessions: [] })
    expect(values.days[0]).toEqual({ mode: 'unset', sessions: [] })
    expect(values).toMatchObject({
      reservationAccepted: 'no',
      outsideFoodAllowed: 'unknown',
      wifiSsid: '',
    })
  })

  it('accepts overnight sessions and rejects overlaps like the backend', () => {
    expect(
      paths(
        withDays({
          5: { mode: 'open', sessions: [{ open: '16:00', close: '02:00' }] },
          6: { mode: 'open', sessions: [{ open: '10:00', close: '22:00' }] },
        }),
      ),
    ).toEqual([])
    expect(
      paths(
        withDays({
          0: {
            mode: 'open',
            sessions: [
              { open: '10:00', close: '15:00' },
              { open: '14:00', close: '22:00' },
            ],
          },
        }),
      ),
    ).toEqual(['days.0.sessions.1.open'])
    expect(
      paths(
        withDays({
          0: { mode: 'open', sessions: [{ open: '01:00', close: '10:00' }] },
          6: { mode: 'open', sessions: [{ open: '20:00', close: '02:00' }] },
        }),
      ),
    ).toEqual(['days.0.sessions.0.open'])
  })

  it('requires a session on open days and distinct times and dates', () => {
    expect(paths(withDays({ 2: { mode: 'open', sessions: [] } }))).toEqual([
      'days.2.mode',
    ])
    expect(
      paths(
        withDays({
          2: { mode: 'open', sessions: [{ open: '10:00', close: '10:00' }] },
        }),
      ),
    ).toEqual(['days.2.sessions.0.close'])
    expect(
      paths(
        info({
          closures: [
            { date: '2026-12-25', note: '' },
            { date: '2026-12-25', note: '' },
          ],
        }),
      ),
    ).toEqual(['closures.1.date'])
  })
})
