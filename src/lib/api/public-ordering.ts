import axios from 'axios'
import { apiClient } from './client'
import type { components, operations } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
}

type JsonRequest<T> = T extends {
  requestBody: { content: { 'application/json': infer Body } }
}
  ? Body
  : never

type GeneratedCatalog = components['schemas']['PublicCatalogResponseDto']
type GeneratedRealtime = components['schemas']['RealtimeCredentialsResponseDto']

export type PublicTable = components['schemas']['PublicTableResponseDto']
export type PublicOrder = components['schemas']['OrderResponseDto']
export type PaymentProof = components['schemas']['PaymentProofResponseDto']
export type MenuItem = components['schemas']['MenuItemResponseDto']
export type CreateOrderInput = JsonRequest<operations['createPublicOrder']>

export interface PublicCatalog extends Omit<
  GeneratedCatalog,
  'taxRate' | 'paymentMethods'
> {
  taxRate: { rateBps: number; effectiveFrom: string }
  paymentMethods: Array<{
    method: 'cash' | 'qris'
    enabled: boolean
  }>
}

export interface RealtimeCredentials extends Omit<
  GeneratedRealtime,
  'subscriptions'
> {
  subscriptions: Array<{ channel: string; token: string }>
}

export const publicOrderingKeys = {
  table: (tableToken: string) =>
    ['public-ordering', 'table', tableToken] as const,
  catalog: (tableToken: string) =>
    ['public-ordering', 'catalog', tableToken] as const,
  order: (orderToken: string) =>
    ['public-ordering', 'order', orderToken] as const,
}

export async function resolvePublicTable(tableToken: string) {
  const response = await apiClient.get<ApiEnvelope<PublicTable>>(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}`,
  )
  return response.data.data
}

export async function getPublicCatalog(tableToken: string) {
  const response = await apiClient.get<ApiEnvelope<PublicCatalog>>(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}/catalog`,
  )
  return response.data.data
}

export async function createPublicOrder(
  tableToken: string,
  input: CreateOrderInput,
  idempotencyKey: string,
) {
  const response = await apiClient.post<ApiEnvelope<PublicOrder>>(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}/orders`,
    input,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  )
  return response.data.data
}

export async function getPublicOrder(orderToken: string) {
  const response = await apiClient.get<ApiEnvelope<PublicOrder>>(
    `/api/v1/public/orders/${encodeURIComponent(orderToken)}`,
  )
  return response.data.data
}

export async function getRealtimeCredentials(orderToken: string) {
  const response = await apiClient.get<ApiEnvelope<RealtimeCredentials>>(
    `/api/v1/public/orders/${encodeURIComponent(orderToken)}/realtime-credentials`,
  )
  return response.data.data
}

export async function submitPaymentProof(
  orderToken: string,
  file: File,
  pending: { storageKey: string; idempotencyKey: string } | null,
  onPending: (value: { storageKey: string; idempotencyKey: string }) => void,
) {
  let attempt = pending
  if (!attempt) {
    const uploadResponse = await apiClient.post<
      ApiEnvelope<components['schemas']['ProofUploadResponseDto']>
    >(
      `/api/v1/public/orders/${encodeURIComponent(orderToken)}/payment-proof-upload`,
      {
        contentType: file.type,
        contentLength: file.size,
      },
    )
    const upload = uploadResponse.data.data
    attempt = {
      storageKey: upload.storageKey,
      idempotencyKey: crypto.randomUUID(),
    }

    const objectResponse = await fetch(upload.uploadUrl, {
      method: 'PUT',
      headers: upload.requiredHeaders as Record<string, string>,
      body: file,
    })
    if (!objectResponse.ok) throw new Error('Upload bukti pembayaran gagal')
    onPending(attempt)
  }

  const confirmResponse = await apiClient.post<ApiEnvelope<PaymentProof>>(
    `/api/v1/public/orders/${encodeURIComponent(orderToken)}/payment-proof-confirm`,
    { storageKey: attempt.storageKey },
    { headers: { 'Idempotency-Key': attempt.idempotencyKey } },
  )
  return confirmResponse.data.data
}

export function publicOrderingError(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }
  const response = error.response?.data as
    | {
        error?: {
          code?: string
          message?: string
          fields?: Record<string, string[] | string>
        }
        message?: string
      }
    | undefined
  return response?.error?.message ?? response?.message ?? fallback
}
