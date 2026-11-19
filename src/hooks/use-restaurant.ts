import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelTaxRate,
  createTaxRate,
  getRestaurantConfig,
  listTaxRates,
  masterDataKeys,
  removeQrisImage,
  replaceQrisImage,
  updateRestaurantConfig,
} from '#/lib/api/master-data'

export function useRestaurantConfig(tenantId: string) {
  return useQuery({
    queryKey: masterDataKeys.restaurant(tenantId),
    queryFn: getRestaurantConfig,
  })
}

function useInvalidateRestaurant(tenantId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({
      queryKey: masterDataKeys.restaurant(tenantId),
    })
}

export function useUpdateRestaurantConfig(tenantId: string) {
  const invalidate = useInvalidateRestaurant(tenantId)
  return useMutation({
    mutationFn: updateRestaurantConfig,
    onSuccess: invalidate,
  })
}

export function useReplaceQrisImage(tenantId: string) {
  const invalidate = useInvalidateRestaurant(tenantId)
  return useMutation({ mutationFn: replaceQrisImage, onSuccess: invalidate })
}

export function useRemoveQrisImage(tenantId: string) {
  const invalidate = useInvalidateRestaurant(tenantId)
  return useMutation({ mutationFn: removeQrisImage, onSuccess: invalidate })
}

export function useTaxRates(tenantId: string, page: number, limit: number) {
  return useQuery({
    queryKey: masterDataKeys.taxes(tenantId, { page, limit }),
    queryFn: () => listTaxRates(page, limit),
  })
}

function useInvalidateTaxes(tenantId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: masterDataKeys.restaurant(tenantId),
      }),
      queryClient.invalidateQueries({
        queryKey: masterDataKeys.taxLists(tenantId),
      }),
    ])
}

export function useCreateTaxRate(tenantId: string) {
  const invalidate = useInvalidateTaxes(tenantId)
  return useMutation({ mutationFn: createTaxRate, onSuccess: invalidate })
}

export function useCancelTaxRate(tenantId: string) {
  const invalidate = useInvalidateTaxes(tenantId)
  return useMutation({ mutationFn: cancelTaxRate, onSuccess: invalidate })
}
