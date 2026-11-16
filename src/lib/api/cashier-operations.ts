import { apiClient, apiMutation } from './client'
import type { components } from './openapi.generated'
import type { PublicCatalog } from './public-ordering'

interface ApiEnvelope<T> {
  data: T
}

export type CashierShift = components['schemas']['CashierShiftResponseDto']

export const cashierOperationKeys = {
  all: (tenantId: string) =>
    ['tenant', tenantId, 'cashier-operations'] as const,
  shift: (tenantId: string) =>
    [...cashierOperationKeys.all(tenantId), 'shift'] as const,
  catalog: (tenantId: string) =>
    [...cashierOperationKeys.all(tenantId), 'catalog'] as const,
}

export async function getCurrentShift() {
  const response = await apiClient.get<
    ApiEnvelope<{ shift: CashierShift | null }>
  >('/api/v1/shifts/current')
  return response.data.data.shift
}

export async function openShift(openingCash: number, idempotencyKey: string) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<CashierShift>>(
      '/api/v1/shifts',
      { openingCash },
      {
        headers: {
          'X-CSRF-Token': csrf,
          'Idempotency-Key': idempotencyKey,
        },
      },
    )
    return response.data.data
  })
}

export async function closeShift(
  shiftId: string,
  countedCash: number,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<CashierShift>>(
      `/api/v1/shifts/${encodeURIComponent(shiftId)}/close`,
      { countedCash },
      {
        headers: {
          'X-CSRF-Token': csrf,
          'Idempotency-Key': idempotencyKey,
        },
      },
    )
    return response.data.data
  })
}

export async function getCashierCatalog() {
  const response = await apiClient.get<ApiEnvelope<PublicCatalog>>(
    '/api/v1/cashier/catalog',
  )
  return response.data.data
}

export function stableOperationKey(key: string) {
  const storageKey = `cashier-operation:${key}`
  const existing = sessionStorage.getItem(storageKey)
  if (existing) return existing
  const value = crypto.randomUUID()
  sessionStorage.setItem(storageKey, value)
  return value
}

export function clearOperationKey(key: string) {
  sessionStorage.removeItem(`cashier-operation:${key}`)
}
