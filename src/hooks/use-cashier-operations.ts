import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cashierOperationKeys,
  clearOperationKey,
  closeShift,
  getCashierCatalog,
  getCurrentShift,
  openShift,
  stableOperationKey,
} from '#/lib/api/cashier-operations'

export function useCurrentShift(tenantId: string) {
  return useQuery({
    queryKey: cashierOperationKeys.shift(tenantId),
    queryFn: getCurrentShift,
    refetchInterval: 10_000,
    retry: 1,
  })
}

export function useCashierCatalog(tenantId: string, enabled: boolean) {
  return useQuery({
    queryKey: cashierOperationKeys.catalog(tenantId),
    queryFn: getCashierCatalog,
    enabled,
    staleTime: 30_000,
  })
}

/** Drops the idempotency key only after the server confirmed the operation. */
function useSettleShift(tenantId: string) {
  const queryClient = useQueryClient()
  return (operation: string) => {
    clearOperationKey(operation)
    void queryClient.invalidateQueries({
      queryKey: cashierOperationKeys.shift(tenantId),
    })
  }
}

export function useOpenShift(tenantId: string) {
  const settle = useSettleShift(tenantId)
  return useMutation({
    mutationFn: (openingCash: number) =>
      openShift(openingCash, stableOperationKey(`shift-open:${openingCash}`)),
    onSuccess: (_data, openingCash) => settle(`shift-open:${openingCash}`),
  })
}

export function useCloseShift(tenantId: string) {
  const settle = useSettleShift(tenantId)
  const operation = (input: { shiftId: string; countedCash: number }) =>
    `shift-close:${input.shiftId}:${input.countedCash}`
  return useMutation({
    mutationFn: (input: { shiftId: string; countedCash: number }) =>
      closeShift(
        input.shiftId,
        input.countedCash,
        stableOperationKey(operation(input)),
      ),
    onSuccess: (_data, input) => settle(operation(input)),
  })
}
