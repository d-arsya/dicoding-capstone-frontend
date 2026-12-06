import { apiClient, apiMutation } from './client'
import type { BodyOf, QueryOf } from './client'
import type { components, operations } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
  meta: ApiMeta | null
}

export interface ApiMeta {
  page: number
  limit: number
  total: number
}

export type Ingredient = components['schemas']['IngredientResponseDto']
export type Purchase = components['schemas']['PurchaseResponseDto']
export type StockBatch = components['schemas']['StockBatchResponseDto']
export type StockLedgerEntry = components['schemas']['StockLedgerResponseDto']
export type MenuRecipe = components['schemas']['MenuRecipeResponseDto']

export type StockOpnameStatus = 'counting' | 'posted' | 'cancelled'
export type StockOpnameScope = 'full' | 'selected'
export type StockOpnameLossReason =
  'damaged' | 'shrinkage' | 'spilled' | 'expired'

export interface StockOpnameLine {
  id: string
  ingredientId: string
  ingredientName: string
  baseUnit: 'gram' | 'milliliter' | 'piece'
  requiresExpiry: boolean
  initialValidQuantity: number
  initialExpiredQuantity: number
  countedAgainstQuantity: number | null
  countedQuantity: number | null
  variance: number | null
  reason: StockOpnameLossReason | 'count_correction' | null
  note: string | null
  gainTotalCost: number | null
  gainExpiresOn: string | null
  costDelta: number | null
  countedAt: string | null
}

export interface StockOpname {
  id: string
  status: StockOpnameStatus
  scope: StockOpnameScope
  revision: number
  startedBy: { id: string; displayName: string }
  postedBy: { id: string; displayName: string } | null
  cancelledBy: { id: string; displayName: string } | null
  startedAt: string
  postedAt: string | null
  cancelledAt: string | null
  totals: {
    ingredientCount: number
    countedCount: number
    adjustedCount: number
    lossCost: number
    gainCost: number
    netCostDelta: number
  }
  lines: StockOpnameLine[]
}

export interface StockOpnameListInput {
  page: number
  limit: number
  status?: StockOpnameStatus
  from?: string
  to?: string
}

export type InventoryForecastItem =
  components['schemas']['InventoryForecastItemDto']
export type InventoryForecastOverview =
  components['schemas']['InventoryForecastOverviewResponseDto']
export type InventoryForecast = InventoryForecastOverview

export type IngredientListInput = QueryOf<operations['listIngredients']>
export type IngredientInput = BodyOf<operations['createIngredient']>
export type IngredientUpdateInput = BodyOf<operations['updateIngredient']>
export type PurchaseListInput = QueryOf<operations['listPurchases']>
export type PurchaseInput = BodyOf<operations['createPurchase']>
export type PurchaseUpdateInput = BodyOf<operations['updatePurchase']>
export type StockBatchListInput = QueryOf<operations['listStockBatches']>
export type StockLedgerListInput = QueryOf<operations['listStockLedger']>
export type MenuRecipeInput = BodyOf<operations['replaceMenuRecipe']>

export interface ListResult<T> {
  items: T[]
  meta: ApiMeta
}

export const inventoryKeys = {
  /** Every cached query of the tenant, not only inventory. */
  tenant: (tenantId: string) => ['tenant', tenantId] as const,
  all: (tenantId: string) =>
    [...inventoryKeys.tenant(tenantId), 'inventory'] as const,
  ingredientLists: (tenantId: string) =>
    [...inventoryKeys.all(tenantId), 'ingredients'] as const,
  ingredients: (tenantId: string, input: IngredientListInput) =>
    [...inventoryKeys.ingredientLists(tenantId), input] as const,
  ingredient: (tenantId: string, id: string) =>
    [...inventoryKeys.all(tenantId), 'ingredient', id] as const,
  purchaseLists: (tenantId: string) =>
    [...inventoryKeys.all(tenantId), 'purchases'] as const,
  purchases: (tenantId: string, input: PurchaseListInput) =>
    [...inventoryKeys.purchaseLists(tenantId), input] as const,
  purchase: (tenantId: string, id: string) =>
    [...inventoryKeys.all(tenantId), 'purchase', id] as const,
  batches: (tenantId: string, input: StockBatchListInput) =>
    [...inventoryKeys.all(tenantId), 'batches', input] as const,
  ledger: (tenantId: string, input: StockLedgerListInput) =>
    [...inventoryKeys.all(tenantId), 'ledger', input] as const,
  recipe: (tenantId: string, menuItemId: string) =>
    [...inventoryKeys.all(tenantId), 'recipe', menuItemId] as const,
  opnameLists: (tenantId: string) =>
    [...inventoryKeys.all(tenantId), 'stock-opnames'] as const,
  opnames: (tenantId: string, input: StockOpnameListInput) =>
    [...inventoryKeys.opnameLists(tenantId), input] as const,
  opname: (tenantId: string, id: string) =>
    [...inventoryKeys.all(tenantId), 'stock-opname', id] as const,
  forecast: (tenantId: string, horizonDays: number) =>
    [...inventoryKeys.all(tenantId), 'forecast', horizonDays] as const,
}

export const listIngredients = (input: IngredientListInput) =>
  list<Ingredient>('/api/v1/ingredients', input)

export async function getIngredient(id: string) {
  return get<Ingredient>(`/api/v1/ingredients/${id}`)
}

export const createIngredient = (input: IngredientInput) =>
  mutate<Ingredient>('post', '/api/v1/ingredients', input)

export const updateIngredient = (id: string, input: IngredientUpdateInput) =>
  mutate<Ingredient>('patch', `/api/v1/ingredients/${id}`, input)

export const listPurchases = (input: PurchaseListInput) =>
  list<Purchase>('/api/v1/purchases', input)

export async function getPurchase(id: string) {
  return get<Purchase>(`/api/v1/purchases/${id}`)
}

export const createPurchase = (input: PurchaseInput) =>
  mutate<Purchase>('post', '/api/v1/purchases', input)

export const updatePurchase = (id: string, input: PurchaseUpdateInput) =>
  mutate<Purchase>('patch', `/api/v1/purchases/${id}`, input)

export const cancelPurchase = (id: string) =>
  mutate<Purchase>('post', `/api/v1/purchases/${id}/cancel`, {})

export async function receivePurchase(id: string, receivedAt: string) {
  const storageKey = `inventory:receive:${id}:${receivedAt}`
  let idempotencyKey = sessionStorage.getItem(storageKey)
  if (!idempotencyKey) {
    idempotencyKey = crypto.randomUUID()
    sessionStorage.setItem(storageKey, idempotencyKey)
  }
  const result = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<Purchase>>(
      `/api/v1/purchases/${id}/receive`,
      { receivedAt },
      {
        headers: {
          'X-CSRF-Token': csrf,
          'Idempotency-Key': idempotencyKey,
        },
      },
    ),
  )
  sessionStorage.removeItem(storageKey)
  return result.data.data
}

export const listStockBatches = (input: StockBatchListInput) =>
  list<StockBatch>('/api/v1/stock-batches', input)

export const listStockLedger = (input: StockLedgerListInput) =>
  list<StockLedgerEntry>('/api/v1/stock-ledger', input)

export async function getMenuRecipe(menuItemId: string) {
  return get<MenuRecipe>(`/api/v1/menu-items/${menuItemId}/recipe`)
}

export async function getInventoryForecast(horizonDays = 7) {
  const response = await apiClient.get<ApiEnvelope<InventoryForecastOverview>>(
    '/api/v1/inventory/forecast',
    { params: { horizonDays } },
  )
  return response.data.data
}

export const replaceMenuRecipe = (menuItemId: string, input: MenuRecipeInput) =>
  mutate<MenuRecipe>('put', `/api/v1/menu-items/${menuItemId}/recipe`, input)

export const listStockOpnames = (input: StockOpnameListInput) =>
  list<StockOpname>('/api/v1/stock-opnames', input)

export const getStockOpname = (id: string) =>
  get<StockOpname>(`/api/v1/stock-opnames/${id}`)

export const createStockOpname = (input: {
  scope: StockOpnameScope
  ingredientIds?: string[] | undefined
}) => mutate<StockOpname>('post', '/api/v1/stock-opnames', input)

export const countStockOpnameLine = (
  id: string,
  ingredientId: string,
  input: { expectedRevision: number; countedQuantity: number },
) =>
  mutate<StockOpname>(
    'put',
    `/api/v1/stock-opnames/${id}/lines/${ingredientId}/count`,
    input,
  )

export const updateStockOpnameLine = (
  id: string,
  ingredientId: string,
  input: {
    expectedRevision: number
    reason?: StockOpnameLossReason | null | undefined
    note?: string | null | undefined
    gainTotalCost?: number | null | undefined
    gainExpiresOn?: string | null | undefined
  },
) =>
  mutate<StockOpname>(
    'patch',
    `/api/v1/stock-opnames/${id}/lines/${ingredientId}`,
    input,
  )

export const cancelStockOpname = (id: string, expectedRevision: number) =>
  mutate<StockOpname>('post', `/api/v1/stock-opnames/${id}/cancel`, {
    expectedRevision,
  })

export async function postStockOpname(id: string, expectedRevision: number) {
  const storageKey = `inventory:opname:post:${id}`
  let parsed: { key: string; revision: number } | null = null
  try {
    const saved = sessionStorage.getItem(storageKey)
    parsed = saved
      ? (JSON.parse(saved) as { key: string; revision: number })
      : null
  } catch {
    sessionStorage.removeItem(storageKey)
  }
  const attempt =
    parsed?.revision === expectedRevision
      ? parsed
      : { key: crypto.randomUUID(), revision: expectedRevision }
  sessionStorage.setItem(storageKey, JSON.stringify(attempt))
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<StockOpname>>(
      `/api/v1/stock-opnames/${id}/post`,
      { expectedRevision },
      {
        headers: {
          'X-CSRF-Token': csrf,
          'Idempotency-Key': attempt.key,
        },
      },
    ),
  )
  sessionStorage.removeItem(storageKey)
  return response.data.data
}

async function get<T>(url: string) {
  const response = await apiClient.get<ApiEnvelope<T>>(url)
  return response.data.data
}

async function list<T>(url: string, params: object): Promise<ListResult<T>> {
  const response = await apiClient.get<ApiEnvelope<T[]>>(url, { params })
  const items = response.data.data
  return {
    items,
    meta: response.data.meta ?? {
      page: 1,
      limit: items.length,
      total: items.length,
    },
  }
}

async function mutate<T>(
  method: 'post' | 'patch' | 'put',
  url: string,
  data: object,
) {
  const response = await apiMutation((csrf) =>
    apiClient.request<ApiEnvelope<T>>({
      method,
      url,
      data,
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
  return response.data.data
}
