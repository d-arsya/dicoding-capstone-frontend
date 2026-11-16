import axios from 'axios'
import { apiClient, apiMutation } from './client'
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

type JsonRequest<T> = T extends {
  requestBody: { content: { 'application/json': infer Body } }
}
  ? Body
  : never

type Query<T> = T extends { parameters: { query?: infer Params } }
  ? NonNullable<Params>
  : never

export type Ingredient = components['schemas']['IngredientResponseDto']
export type Purchase = components['schemas']['PurchaseResponseDto']
export type StockBatch = components['schemas']['StockBatchResponseDto']
export type StockLedgerEntry = components['schemas']['StockLedgerResponseDto']
export type MenuRecipe = components['schemas']['MenuRecipeResponseDto']

export type IngredientListInput = Query<operations['listIngredients']>
export type IngredientInput = JsonRequest<operations['createIngredient']>
export type IngredientUpdateInput = JsonRequest<operations['updateIngredient']>
export type PurchaseListInput = Query<operations['listPurchases']>
export type PurchaseInput = JsonRequest<operations['createPurchase']>
export type PurchaseUpdateInput = JsonRequest<operations['updatePurchase']>
export type StockBatchListInput = Query<operations['listStockBatches']>
export type StockLedgerListInput = Query<operations['listStockLedger']>
export type MenuRecipeInput = JsonRequest<operations['replaceMenuRecipe']>

export interface ListResult<T> {
  items: T[]
  meta: ApiMeta
}

export const inventoryKeys = {
  all: (tenantId: string) => ['tenant', tenantId, 'inventory'] as const,
  ingredients: (tenantId: string, input: IngredientListInput) =>
    [...inventoryKeys.all(tenantId), 'ingredients', input] as const,
  ingredient: (tenantId: string, id: string) =>
    [...inventoryKeys.all(tenantId), 'ingredient', id] as const,
  purchases: (tenantId: string, input: PurchaseListInput) =>
    [...inventoryKeys.all(tenantId), 'purchases', input] as const,
  purchase: (tenantId: string, id: string) =>
    [...inventoryKeys.all(tenantId), 'purchase', id] as const,
  batches: (tenantId: string, input: StockBatchListInput) =>
    [...inventoryKeys.all(tenantId), 'batches', input] as const,
  ledger: (tenantId: string, input: StockLedgerListInput) =>
    [...inventoryKeys.all(tenantId), 'ledger', input] as const,
  recipe: (tenantId: string, menuItemId: string) =>
    [...inventoryKeys.all(tenantId), 'recipe', menuItemId] as const,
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

export const replaceMenuRecipe = (menuItemId: string, input: MenuRecipeInput) =>
  mutate<MenuRecipe>('put', `/api/v1/menu-items/${menuItemId}/recipe`, input)

const localizedErrors: Record<string, string> = {
  INGREDIENT_NAME_EXISTS: 'Nama bahan sudah digunakan.',
  INGREDIENT_IN_USE: 'Bahan masih digunakan dan tidak dapat dinonaktifkan.',
  EXPIRY_POLICY_CONFLICT:
    'Aturan kedaluwarsa bertentangan dengan stok yang ada.',
  EXPIRY_REQUIRED: 'Tanggal kedaluwarsa wajib diisi untuk bahan ini.',
  EXPIRY_INVALID: 'Tanggal kedaluwarsa tidak valid.',
  PURCHASE_DATE_INVALID: 'Tanggal pembelian tidak valid.',
  PURCHASE_NOT_EDITABLE: 'Pembelian ini tidak lagi dapat diubah.',
  PURCHASE_ALREADY_RECEIVED: 'Pembelian sudah pernah diterima.',
  BOM_REVISION_CONFLICT:
    'Resep telah berubah. Data terbaru sedang dimuat ulang.',
  BOM_INVALID: 'Komponen resep tidak valid.',
}

export function inventoryApiError(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }
  const body = error.response?.data as
    | { error?: { code?: string; message?: string }; message?: string }
    | undefined
  const code = body?.error?.code
  return (
    (code && localizedErrors[code]) ||
    body?.error?.message ||
    body?.message ||
    fallback
  )
}

export function inventoryApiErrorCode(error: unknown) {
  if (!axios.isAxiosError(error)) return undefined
  const body = error.response?.data as { error?: { code?: string } } | undefined
  return body?.error?.code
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
