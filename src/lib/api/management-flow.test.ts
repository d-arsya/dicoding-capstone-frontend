import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getInventoryForecast,
  inventoryKeys,
  listIngredients,
  postStockOpname,
  receivePurchase,
} from './inventory'
import {
  createCategory,
  createTable,
  createTaxRate,
  listMenuItems,
  listTables,
  listTaxRates,
  masterDataKeys,
} from './master-data'
import {
  getReportingAssistant,
  getReportingOverview,
  listReportingShifts,
  reportingKeys,
} from './reporting'
import { createTenantStaff, listTenantStaff, tenantStaffKeys } from './tenant'
import {
  getCashierRecommendations,
  getRecommendationSettings,
  recommendationKeys,
} from './recommendation'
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

describe('inventory API boundary', () => {
  it('forwards warehouse search and seven-day forecast separately per tenant', async () => {
    api.respondWith([])
    await listIngredients({ page: 2, limit: 10, search: 'beras' })
    api.respondWith({ horizonDays: 7, items: [] })
    await getInventoryForecast()

    expect(businessCalls()[0]?.url).toBe('/api/v1/ingredients')
    expect(businessCalls()[0]?.params).toEqual({
      page: 2,
      limit: 10,
      search: 'beras',
    })
    expect(businessCalls()[1]?.url).toBe('/api/v1/inventory/forecast')
    expect(businessCalls()[1]?.params).toEqual({ horizonDays: 7 })
    expect(inventoryKeys.forecast('tenant-a', 7)).not.toEqual(
      inventoryKeys.forecast('tenant-b', 7),
    )
  })

  it('retains a purchase-receive key after failure and clears it after success', async () => {
    api.rejectWith(503, { error: { code: 'UPSTREAM_UNAVAILABLE' } })
    await expect(
      receivePurchase('purchase-1', '2026-12-17'),
    ).rejects.toMatchObject({ response: { status: 503 } })
    const failed = businessCalls()[0]?.headers.get('Idempotency-Key')
    expect(failed).toBeTruthy()

    api.respondWith({ id: 'purchase-1', status: 'received' })
    await receivePurchase('purchase-1', '2026-12-17')
    expect(businessCalls()[1]?.headers.get('Idempotency-Key')).toBe(failed)
    expect(businessCalls()[1]?.headers.get('X-CSRF-Token')).toBe('csrf-test')
    await receivePurchase('purchase-1', '2026-12-17')
    expect(businessCalls()[2]?.headers.get('Idempotency-Key')).not.toBe(failed)
  })

  it('retries stock opname posting at one revision but rotates key for a new revision', async () => {
    api.rejectWith(409, { error: { code: 'REVISION_CONFLICT' } })
    await expect(postStockOpname('opname-1', 3)).rejects.toMatchObject({
      response: { status: 409 },
    })
    const first = businessCalls()[0]?.headers.get('Idempotency-Key')
    await expect(postStockOpname('opname-1', 3)).rejects.toMatchObject({
      response: { status: 409 },
    })
    expect(businessCalls()[1]?.headers.get('Idempotency-Key')).toBe(first)
    await expect(postStockOpname('opname-1', 4)).rejects.toMatchObject({
      response: { status: 409 },
    })
    expect(businessCalls()[2]?.headers.get('Idempotency-Key')).not.toBe(first)
    expect(JSON.parse(String(businessCalls()[2]?.data))).toEqual({
      expectedRevision: 4,
    })
  })
})

describe('settings, staff, and reporting API boundary', () => {
  it('keeps menu/table filters and tax rate pagination in the request', async () => {
    api.respondWith([])
    await listMenuItems({
      page: 2,
      limit: 10,
      search: 'Ayam',
      categoryId: 'food',
    })
    await listTables({ page: 1, limit: 10, search: 'O02' })
    await listTaxRates(2, 10)
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/menu-items',
      '/api/v1/tables',
      '/api/v1/restaurant-config/tax-rates',
    ])
    expect(businessCalls()[0]?.params).toMatchObject({
      search: 'Ayam',
      categoryId: 'food',
    })
    expect(businessCalls()[1]?.params).toMatchObject({ search: 'O02' })
    expect(businessCalls()[2]?.params).toEqual({ page: 2, limit: 10 })
    expect(
      masterDataKeys.tables('tenant-a', { page: 1, limit: 10 }),
    ).not.toEqual(masterDataKeys.tables('tenant-b', { page: 1, limit: 10 }))
  })

  it('sends category, table, and tax writes with CSRF and no tenant header', async () => {
    api.respondWith({ id: 'new' })
    await createCategory({
      name: 'Makanan',
      description: '',
      sortOrder: 0,
      isActive: true,
    })
    await createTable({ code: 'O02', name: 'Outdoor 2' })
    await createTaxRate({ rateBps: 1000, effectiveFrom: '2026-12-18' })
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/categories',
      '/api/v1/tables',
      '/api/v1/restaurant-config/tax-rates',
    ])
    for (const call of businessCalls()) {
      expect(call.headers.get('X-CSRF-Token')).toBe('csrf-test')
      expect(call.headers.get('X-Tenant-Id')).toBeUndefined()
    }
    expect(JSON.parse(String(businessCalls()[2]?.data))).toEqual({
      rateBps: 1000,
      effectiveFrom: '2026-12-18',
    })
  })

  it('lists staff and submits creation without a client-selected tenant', async () => {
    api.respondWith([])
    await listTenantStaff({ page: 1, limit: 10 })
    api.respondWith({ id: 'staff-1' })
    await createTenantStaff({
      email: 'cashier@example.test',
      displayName: 'Cashier',
      role: 'cashier',
      password: 'password123',
      pin: '1234',
    })
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/staff',
      '/api/v1/staff',
    ])
    expect(JSON.parse(String(businessCalls()[1]?.data))).toMatchObject({
      role: 'cashier',
    })
    expect(businessCalls()[1]?.headers.get('X-Tenant-Id')).toBeUndefined()
    expect(
      tenantStaffKeys.list('tenant-a', { page: 1, limit: 10 }),
    ).not.toEqual(tenantStaffKeys.list('tenant-b', { page: 1, limit: 10 }))
  })

  it('handles an empty staff list for cashier and propagates 403 on unauthorized creation', async () => {
    api.respondWith([])
    expect(await listTenantStaff({ page: 1, limit: 8 })).toEqual({
      items: [],
      meta: { page: 1, limit: 8, total: 0 },
    })

    api.rejectWith(403, { error: { code: 'STAFF_SCOPE_FORBIDDEN' } })
    await expect(
      createTenantStaff({
        email: 'unauth@example.test',
        displayName: 'Unauthorized',
        role: 'cashier',
        password: 'password123',
        pin: '1234',
      }),
    ).rejects.toMatchObject({ response: { status: 403 } })
  })

  it('forwards reporting period filters and rejects invalid-range responses', async () => {
    api.respondWith({ paidOrders: 4 })
    await getReportingOverview({ from: '2026-12-01', to: '2026-12-17' })
    api.respondWith([])
    await listReportingShifts({ page: 2, limit: 10 })
    await getReportingAssistant({ from: '2026-12-01', to: '2026-12-17' })
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/reports/overview',
      '/api/v1/reports/shifts',
      '/api/v1/reports/assistant',
    ])
    expect(businessCalls()[0]?.params).toEqual({
      from: '2026-12-01',
      to: '2026-12-17',
    })
    expect(
      reportingKeys.overview('tenant-a', { from: '2026-12-01' }),
    ).not.toEqual(reportingKeys.overview('tenant-b', { from: '2026-12-01' }))

    api.rejectWith(400, { error: { code: 'INVALID_DATE_RANGE' } })
    await expect(
      getReportingOverview({ from: '2026-12-17', to: '2026-12-01' }),
    ).rejects.toMatchObject({ response: { status: 400 } })
  })

  it('keeps recommendation curation separate from cashier suggestions', async () => {
    api.respondWith({ items: [] })
    await getRecommendationSettings()
    await getCashierRecommendations(['tea', 'rice'])
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/recommendation-settings',
      '/api/v1/cashier/recommendations',
    ])
    expect(businessCalls()[1]?.params).toEqual({ cart: 'tea,rice' })
    expect(recommendationKeys.settings('tenant-a')).not.toEqual(
      recommendationKeys.settings('tenant-b'),
    )
  })
})
