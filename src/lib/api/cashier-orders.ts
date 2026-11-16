import axios from 'axios'
import { apiClient, apiMutation } from './client'
import type { components, operations } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
  meta?: { page: number; limit: number; total: number } | null
}

type JsonRequest<T> = T extends {
  requestBody: { content: { 'application/json': infer Body } }
}
  ? Body
  : never

export type CashierOrder = components['schemas']['OrderQueueResponseDto']
export type CashierOrderDetail =
  components['schemas']['StaffOrderDetailResponseDto']
export type PaymentSettlement =
  components['schemas']['PaymentSettlementResponseDto']
export type OrderTransition =
  components['schemas']['OrderTransitionResponseDto']
export type ProofRejection =
  components['schemas']['PaymentProofRejectionResponseDto']
export type PaymentProofAccess =
  components['schemas']['PaymentProofAccessResponseDto']
export type CashierListInput = NonNullable<
  operations['listCashierOrders']['parameters']['query']
>
export type ProofAcceptInput = JsonRequest<operations['acceptPaymentProof']>
export type ProofRejectInput = JsonRequest<operations['rejectPaymentProof']>
export type TransitionInput = JsonRequest<operations['transitionOrderStatus']>

export interface StaffRealtimeCredentials {
  url: string
  connectionToken: string
  expiresAt: string
  subscriptions: Array<{ channel: string; token: string }>
}

export const cashierOrderKeys = {
  all: (tenantId: string) => ['tenant', tenantId, 'cashier-orders'] as const,
  list: (tenantId: string, input: CashierListInput) =>
    [...cashierOrderKeys.all(tenantId), 'list', input] as const,
  detail: (tenantId: string, id: string) =>
    [...cashierOrderKeys.all(tenantId), 'detail', id] as const,
}

export type AdditionalOrderInput = JsonRequest<
  operations['createAdditionalCashierOrder']
>
export type ReceiptData = components['schemas']['ReceiptResponseDto']

export async function listCashierOrders(input: CashierListInput = {}) {
  const response = await apiClient.get<ApiEnvelope<CashierOrder[]>>(
    '/api/v1/orders',
    { params: input },
  )
  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page: input.page ?? 1,
      limit: input.limit ?? 50,
      total: response.data.data.length,
    },
  }
}

export async function getCashierOrder(id: string) {
  const response = await apiClient.get<ApiEnvelope<CashierOrderDetail>>(
    `/api/v1/orders/${encodeURIComponent(id)}`,
  )
  return response.data.data
}

export async function confirmCashPayment(
  orderId: string,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<PaymentSettlement>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/confirm-cash`,
      undefined,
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

export async function acceptPaymentProof(
  orderId: string,
  attemptId: string,
  input: ProofAcceptInput,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<PaymentSettlement>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/payment-proofs/${encodeURIComponent(attemptId)}/accept`,
      input,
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

export async function rejectPaymentProof(
  orderId: string,
  attemptId: string,
  input: ProofRejectInput,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<ProofRejection>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/payment-proofs/${encodeURIComponent(attemptId)}/reject`,
      input,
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

export async function accessPaymentProof(orderId: string, attemptId: string) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<PaymentProofAccess>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/payment-proofs/${encodeURIComponent(attemptId)}/access`,
      undefined,
      { headers: { 'X-CSRF-Token': csrf } },
    )
    return response.data.data
  })
}

export async function transitionOrder(
  orderId: string,
  input: TransitionInput,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<OrderTransition>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/transition`,
      input,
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

export async function createAdditionalOrder(
  sourceOrderId: string,
  input: AdditionalOrderInput,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<CashierOrderDetail>>(
      `/api/v1/orders/${encodeURIComponent(sourceOrderId)}/additional-orders`,
      input,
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

export async function voidCashierOrder(
  orderId: string,
  reason: string,
  ownerPin: string,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<{ orderId: string }>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/void`,
      { reason },
      {
        headers: {
          'X-CSRF-Token': csrf,
          'X-Action-Pin': ownerPin,
          'Idempotency-Key': idempotencyKey,
        },
      },
    )
    return response.data.data
  })
}

export async function confirmManualQris(
  orderId: string,
  externalReference: string | undefined,
  idempotencyKey: string,
) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<PaymentSettlement>>(
      `/api/v1/orders/${encodeURIComponent(orderId)}/confirm-qris`,
      {
        externalVerificationConfirmed: true,
        externalReference: externalReference || undefined,
      },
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

export async function getCashierReceipt(orderId: string) {
  const response = await apiClient.get<ApiEnvelope<ReceiptData>>(
    `/api/v1/orders/${encodeURIComponent(orderId)}/receipt`,
  )
  return response.data.data
}

export async function getStaffRealtimeCredentials() {
  const response = await apiClient.get<ApiEnvelope<StaffRealtimeCredentials>>(
    '/api/v1/realtime/credentials',
  )
  return response.data.data
}

export function cashierOrderError(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }
  const response = error.response?.data as
    { error?: { message?: string }; message?: string } | undefined
  return response?.error?.message ?? response?.message ?? fallback
}
