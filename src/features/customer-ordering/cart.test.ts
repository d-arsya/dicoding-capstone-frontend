import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CreateOrderInput } from '#/lib/api/public-ordering'
import {
  checkoutAttempt,
  clearCheckoutAttempt,
  loadCart,
  loadStoredOrderTokens,
  rememberOrder,
  saveCart,
} from './cart'
import type { CartLine } from './cart'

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
