import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cashierOperationKeys,
  clearOperationKey,
  closeShift,
  getCurrentShift,
  openShift,
  stableOperationKey,
} from './cashier-operations'
import {
  cashierOrderKeys,
  confirmCashPayment,
  confirmManualQris,
  createAdditionalOrder,
  getCashierReceipt,
  listCashierOrders,
  transitionOrder,
  voidCashierOrder,
} from './cashier-orders'
import { handleComplaint, listActiveComplaints } from './complaints'
import { installApiAdapter } from '#/test/api-adapter'

let api: ReturnType<typeof installApiAdapter>

beforeEach(() => {
  api = installApiAdapter()
  const entries = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
    removeItem: (key: string) => void entries.delete(key),
  })
})
afterEach(() => {
  api.restore()
  vi.unstubAllGlobals()
})

const businessCalls = () =>
  api.calls.filter((call) => call.url !== '/api/v1/auth/csrf')

describe('cashier shift and queue API boundary', () => {
  it('keeps queue and shift cache keys tenant-specific and forwards queue filters', async () => {
    api.respondWith([])
    expect(
      await listCashierOrders({
        status: 'pending_payment',
        page: 2,
        limit: 10,
      }),
    ).toEqual({
      items: [],
      meta: { page: 2, limit: 10, total: 0 },
    })
    expect(businessCalls()[0]?.params).toEqual({
      status: 'pending_payment',
      page: 2,
      limit: 10,
    })
    expect(cashierOrderKeys.all('tenant-a')).not.toEqual(
      cashierOrderKeys.all('tenant-b'),
    )
    expect(cashierOperationKeys.shift('tenant-a')).not.toEqual(
      cashierOperationKeys.shift('tenant-b'),
    )
  })

  it('reuses an operation key until success and sends CSRF with shift cash', async () => {
    api.respondWith({ shift: null })
    expect(await getCurrentShift()).toBeNull()
    const key = stableOperationKey('shift-open:200000')
    expect(stableOperationKey('shift-open:200000')).toBe(key)

    api.respondWith({ id: 'shift-1' })
    await openShift(200000, key)
    await closeShift('shift/one', 200000, 'close-key')
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/shifts/current',
      '/api/v1/shifts',
      '/api/v1/shifts/shift%2Fone/close',
    ])
    expect(JSON.parse(String(businessCalls()[1]?.data))).toEqual({
      openingCash: 200000,
    })
    expect(JSON.parse(String(businessCalls()[2]?.data))).toEqual({
      countedCash: 200000,
    })
    expect(businessCalls()[1]?.headers.get('X-CSRF-Token')).toBe('csrf-test')
    expect(businessCalls()[1]?.headers.get('Idempotency-Key')).toBe(key)
    clearOperationKey('shift-open:200000')
    expect(stableOperationKey('shift-open:200000')).not.toBe(key)
  })
})

describe('cashier settlement and complaint API boundary', () => {
  it('sends explicit payment and transition operations with retry keys', async () => {
    api.respondWith({ orderId: 'order-1' })
    await confirmCashPayment('order/one', 'cash-key')
    await transitionOrder('order/one', { status: 'processing' }, 'step-key')
    await confirmManualQris('order/one', 'merchant-123', 'qris-key')

    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/orders/order%2Fone/confirm-cash',
      '/api/v1/orders/order%2Fone/transition',
      '/api/v1/orders/order%2Fone/confirm-qris',
    ])
    expect(
      businessCalls().map((call) => call.headers.get('Idempotency-Key')),
    ).toEqual(['cash-key', 'step-key', 'qris-key'])
    expect(JSON.parse(String(businessCalls()[2]?.data))).toEqual({
      externalVerificationConfirmed: true,
      externalReference: 'merchant-123',
    })
  })

  it('keeps Owner PIN out of the void body and creates a separate invoice', async () => {
    api.respondWith({ id: 'order-2' })
    await voidCashierOrder('order/one', 'Pelanggan batal', '1234', 'void-key')
    await createAdditionalOrder(
      'order/one',
      {
        paymentMethod: 'qris',
        items: [{ menuItemId: 'tea', quantity: 1, optionChoiceIds: [] }],
      },
      'additional-key',
    )
    expect(JSON.parse(String(businessCalls()[0]?.data))).toEqual({
      reason: 'Pelanggan batal',
    })
    expect(businessCalls()[0]?.headers.get('X-Action-Pin')).toBe('1234')
    expect(businessCalls()[0]?.headers.get('Idempotency-Key')).toBe('void-key')
    expect(businessCalls()[1]?.url).toBe(
      '/api/v1/orders/order%2Fone/additional-orders',
    )
    expect(JSON.parse(String(businessCalls()[1]?.data))).toMatchObject({
      paymentMethod: 'qris',
      items: [{ menuItemId: 'tea', quantity: 1 }],
    })
  })

  it('propagates a failed void and reads receipts only from the receipt endpoint', async () => {
    api.rejectWith(403, { error: { code: 'INVALID_ACTION_PIN' } })
    await expect(
      voidCashierOrder('order-1', 'reason', '9999', 'void-key'),
    ).rejects.toMatchObject({ response: { status: 403 } })
    api.respondWith({ invoiceNumber: 'INV-1' })
    expect(await getCashierReceipt('order/one')).toEqual({
      invoiceNumber: 'INV-1',
    })
    expect(businessCalls()[1]?.url).toBe('/api/v1/orders/order%2Fone/receipt')
  })

  it('uses the limited cashier complaint feed and CSRF-protected handle action', async () => {
    api.respondWith({ items: [{ id: 'complaint-1', tableCode: 'A01' }] })
    expect(await listActiveComplaints()).toEqual([
      { id: 'complaint-1', tableCode: 'A01' },
    ])
    expect(businessCalls()[0]?.url).toBe('/api/v1/cashier/complaints')

    api.respondWith({ id: 'complaint-1', status: 'handled' })
    await handleComplaint('complaint/one')
    expect(businessCalls()[1]?.url).toBe(
      '/api/v1/cashier/complaints/complaint%2Fone/handle',
    )
    expect(businessCalls()[1]?.headers.get('X-CSRF-Token')).toBe('csrf-test')
  })
})
