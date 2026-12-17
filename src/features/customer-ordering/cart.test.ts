import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CreateOrderInput, PublicCatalog } from '#/lib/api/public-ordering'
import type { CartOperation } from '#/lib/api/chatbot'
import {
  applyCartOperations,
  calculateTotals,
  checkoutAttempt,
  clearCheckoutAttempt,
  loadCart,
  loadStoredOrderTokens,
  reconcileCart,
  rememberOrder,
  saveCart,
} from './cart'

type CartLine = ReturnType<typeof loadCart>[number]

const line: CartLine = {
  id: 'tea||',
  menuItemId: 'tea',
  optionChoiceIds: [],
  note: '',
  quantity: 1,
}
const order: CreateOrderInput = {
  customerPhone: '081234567890',
  paymentMethod: 'cash',
  items: [{ menuItemId: 'tea', quantity: 1, optionChoiceIds: [] }],
}
const catalog = {
  taxRate: { rateBps: 1000, effectiveFrom: '2026-12-17' },
  categories: [
    {
      items: [
        {
          id: 'tea',
          price: 10000,
          effectiveAvailable: true,
          optionGroups: [
            {
              minSelections: 1,
              maxSelections: 1,
              choices: [
                { id: 'boba', priceDelta: 2000 },
                { id: 'plain', priceDelta: 0 },
              ],
            },
          ],
        },
      ],
    },
  ],
} as unknown as PublicCatalog

function memoryStorage() {
  const entries = new Map<string, string>()
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
    removeItem: (key: string) => void entries.delete(key),
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
  vi.stubGlobal('sessionStorage', memoryStorage())
})

afterEach(() => vi.unstubAllGlobals())

describe('customer cart persistence', () => {
  it('keeps cart data scoped to each table token and removes an empty cart', () => {
    saveCart('tenant-a-table', [line])
    expect(loadCart('tenant-a-table')).toEqual([line])
    expect(loadCart('tenant-b-table')).toEqual([])

    saveCart('tenant-b-table', [{ ...line, quantity: 2 }])
    saveCart('tenant-a-table', [])
    expect(loadCart('tenant-a-table')).toEqual([])
    expect(loadCart('tenant-b-table')).toEqual([{ ...line, quantity: 2 }])
  })

  it('discards expired and corrupt cart entries', () => {
    localStorage.setItem(
      'tumbass:cart:v1:expired-table',
      JSON.stringify({
        version: 1,
        updatedAt: Date.now() - 24 * 60 * 60 * 1000 - 1,
        lines: [line],
      }),
    )
    localStorage.setItem('tumbass:cart:v1:corrupt-table', '{')

    for (const token of ['expired-table', 'corrupt-table']) {
      expect(loadCart(token)).toEqual([])
      expect(localStorage.getItem(`tumbass:cart:v1:${token}`)).toBeNull()
    }
  })

  it('keeps remembered orders scoped to the backend restaurant ID', () => {
    rememberOrder('tenant-a', 'order-a')
    expect(loadStoredOrderTokens('tenant-a')).toEqual(['order-a'])
    expect(loadStoredOrderTokens('tenant-b')).toEqual([])
  })
})

describe('checkout retry key', () => {
  it('reuses a key for the same pending request and scopes it to a table', () => {
    const first = checkoutAttempt('tenant-a-table', order)

    expect(checkoutAttempt('tenant-a-table', { ...order })).toBe(first)
    expect(checkoutAttempt('tenant-b-table', order)).not.toBe(first)
  })

  it('creates a new key for a changed request or completed checkout', () => {
    const first = checkoutAttempt('table', order)
    const changedPayload = {
      ...order,
      customerPhone: '081234567891',
    }
    const changed = checkoutAttempt('table', changedPayload)
    expect(changed).not.toBe(first)

    clearCheckoutAttempt('table')
    expect(checkoutAttempt('table', changedPayload)).not.toBe(changed)
  })

  it('replaces expired and corrupt pending attempts', () => {
    sessionStorage.setItem(
      'tumbass:checkout:v1:expired-table',
      JSON.stringify({
        createdAt: Date.now() - 30 * 60 * 1000 - 1,
        idempotencyKey: 'expired-key',
        payload: order,
      }),
    )
    sessionStorage.setItem('tumbass:checkout:v1:corrupt-table', '{')

    expect(checkoutAttempt('expired-table', order)).not.toBe('expired-key')
    expect(checkoutAttempt('corrupt-table', order)).toBeTruthy()
    expect(checkoutAttempt('corrupt-table', order)).toBe(
      checkoutAttempt('corrupt-table', order),
    )
  })
})

describe('catalog and chatbot cart reconciliation', () => {
  const selected = {
    ...line,
    id: 'tea|boba|',
    optionChoiceIds: ['boba'],
    quantity: 2,
  }

  it('drops unavailable or invalid options before checkout and totals valid selections', () => {
    const invalid = { ...line, id: 'invalid', optionChoiceIds: ['missing'] }
    const reconciled = reconcileCart([selected, invalid], catalog)
    expect(reconciled).toEqual({ lines: [selected], removed: 1 })
    expect(calculateTotals(reconciled.lines, catalog)).toEqual({
      subtotal: 24000,
      taxRateBps: 1000,
      taxAmount: 2400,
      grandTotal: 26400,
    })
    const unavailable = {
      ...catalog,
      categories: [
        {
          ...catalog.categories[0],
          items: [
            {
              ...catalog.categories[0]?.items[0],
              effectiveAvailable: false,
            },
          ],
        },
      ],
    } as PublicCatalog
    expect(reconcileCart([selected], unavailable).removed).toBe(1)
  })

  it('applies chat additions to the current cart and flags unknown menu IDs', () => {
    const operations: CartOperation[] = [
      {
        op: 'tambah',
        menuItemId: 'tea',
        optionChoiceIds: ['boba'],
        note: '',
        quantity: 1,
      },
      {
        op: 'tambah',
        menuItemId: 'new-menu',
        optionChoiceIds: [],
        note: '',
        quantity: 1,
      },
    ]
    const result = applyCartOperations([selected], operations, catalog)
    expect(result.lines).toEqual([
      { ...selected, quantity: 3 },
      {
        id: 'new-menu||',
        menuItemId: 'new-menu',
        optionChoiceIds: [],
        note: '',
        quantity: 1,
      },
    ])
    expect(result.unknownMenu).toBe(true)
    expect(result.removed).toBe(0)
  })
})
