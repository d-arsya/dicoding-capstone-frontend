import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  acceptPaymentProof,
  accessPaymentProof,
  cashierOrderKeys,
  confirmCashPayment,
  confirmManualQris,
  createAdditionalOrder,
  getCashierOrder,
  getCashierReceipt,
  getStaffRealtimeCredentials,
  listCashierOrders,
  rejectPaymentProof,
  transitionOrder,
  voidCashierOrder,
} from '#/lib/api/cashier-orders'
import type {
  AdditionalOrderInput,
  CashierListInput,
  ProofRejectInput,
  TransitionInput,
} from '#/lib/api/cashier-orders'
import {
  cashierOperationKeys,
  clearOperationKey,
  stableOperationKey,
} from '#/lib/api/cashier-operations'
import { useRealtimeInvalidation } from '#/lib/realtime/use-realtime-invalidation'

type ProofAttempt = { orderId: string; attemptId: string }

export function useCashierOrders(tenantId: string, input: CashierListInput) {
  return useQuery({
    queryKey: cashierOrderKeys.list(tenantId, input),
    queryFn: () => listCashierOrders(input),
    refetchInterval: 10_000,
    retry: 1,
  })
}

export function useCashierOrder(tenantId: string, id: string | null) {
  return useQuery({
    queryKey: cashierOrderKeys.detail(tenantId, id ?? ''),
    queryFn: () => getCashierOrder(id ?? ''),
    enabled: Boolean(id),
    retry: 1,
  })
}

export function useCashierReceipt(tenantId: string, orderId: string) {
  return useQuery({
    queryKey: cashierOrderKeys.receipt(tenantId, orderId),
    queryFn: () => getCashierReceipt(orderId),
    retry: 1,
  })
}

/** Live refresh of the queue and shift; the 10-second polling stays the fallback. */
export function useCashierRealtime(tenantId: string) {
  useRealtimeInvalidation({
    connectionKey: tenantId,
    getCredentials: getStaffRealtimeCredentials,
    queryKeys: [
      cashierOrderKeys.all(tenantId),
      cashierOperationKeys.shift(tenantId),
    ],
  })
}

/** Drops the idempotency key only after the server confirmed the operation. */
function useSettleOperation(tenantId: string) {
  const queryClient = useQueryClient()
  return (operation?: string) => {
    if (operation) clearOperationKey(operation)
    void queryClient.invalidateQueries({
      queryKey: cashierOrderKeys.all(tenantId),
    })
    void queryClient.invalidateQueries({
      queryKey: cashierOperationKeys.shift(tenantId),
    })
  }
}

export function useConfirmCashPayment(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (orderId: string) =>
      confirmCashPayment(orderId, stableOperationKey(`cash:${orderId}`)),
    onSuccess: (_data, orderId) => settle(`cash:${orderId}`),
  })
}

const acceptOperation = ({ orderId, attemptId }: ProofAttempt) =>
  `proof-accept:${orderId}:${attemptId}`

export function useAcceptPaymentProof(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (input: ProofAttempt) =>
      acceptPaymentProof(
        input.orderId,
        input.attemptId,
        { externalVerificationConfirmed: true },
        stableOperationKey(acceptOperation(input)),
      ),
    onSuccess: (_data, input) => settle(acceptOperation(input)),
  })
}

const rejectOperation = ({ orderId, attemptId }: ProofAttempt) =>
  `proof-reject:${orderId}:${attemptId}`

export function useRejectPaymentProof(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (input: ProofAttempt & { payload: ProofRejectInput }) =>
      rejectPaymentProof(
        input.orderId,
        input.attemptId,
        input.payload,
        stableOperationKey(rejectOperation(input)),
      ),
    onSuccess: (_data, input) => settle(rejectOperation(input)),
  })
}

export function useTransitionOrder(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (input: {
      orderId: string
      status: TransitionInput['status']
    }) =>
      transitionOrder(
        input.orderId,
        { status: input.status },
        crypto.randomUUID(),
      ),
    onSuccess: () => settle(),
  })
}

/** Returns a short-lived signed URL; no cache effects. */
export function useAccessPaymentProof() {
  return useMutation({
    mutationFn: ({ orderId, attemptId }: ProofAttempt) =>
      accessPaymentProof(orderId, attemptId),
  })
}

export function useCreateAdditionalOrder(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (input: { orderId: string; order: AdditionalOrderInput }) =>
      createAdditionalOrder(
        input.orderId,
        input.order,
        stableOperationKey(`additional:${input.orderId}`),
      ),
    onSuccess: (_data, { orderId }) => settle(`additional:${orderId}`),
  })
}

/** The Owner PIN only travels in the `X-Action-Pin` header. */
export function useVoidCashierOrder(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (input: {
      orderId: string
      reason: string
      ownerPin: string
    }) =>
      voidCashierOrder(
        input.orderId,
        input.reason,
        input.ownerPin,
        stableOperationKey(`void:${input.orderId}`),
      ),
    onSuccess: (_data, { orderId }) => settle(`void:${orderId}`),
  })
}

export function useConfirmManualQris(tenantId: string) {
  const settle = useSettleOperation(tenantId)
  return useMutation({
    mutationFn: (input: { orderId: string; externalReference: string }) =>
      confirmManualQris(
        input.orderId,
        input.externalReference || undefined,
        stableOperationKey(`manual-qris:${input.orderId}`),
      ),
    onSuccess: (_data, { orderId }) => settle(`manual-qris:${orderId}`),
  })
}
