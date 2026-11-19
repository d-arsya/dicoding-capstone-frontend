import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelStockOpname,
  countStockOpnameLine,
  createStockOpname,
  getStockOpname,
  inventoryKeys,
  listStockOpnames,
  postStockOpname,
  updateStockOpnameLine,
} from '#/lib/api/inventory'
import type { StockOpname, StockOpnameListInput } from '#/lib/api/inventory'
import { apiErrorCode } from '#/lib/api/errors'

type CountLineInput = Parameters<typeof countStockOpnameLine>[2] & {
  ingredientId: string
}
type UpdateLineInput = Parameters<typeof updateStockOpnameLine>[2] & {
  ingredientId: string
}

export function useStockOpnames(tenantId: string, input: StockOpnameListInput) {
  return useQuery({
    queryKey: inventoryKeys.opnames(tenantId, input),
    queryFn: () => listStockOpnames(input),
  })
}

export function useStockOpname(tenantId: string, id: string) {
  return useQuery({
    queryKey: inventoryKeys.opname(tenantId, id),
    queryFn: () => getStockOpname(id),
  })
}

export function useCreateStockOpname(tenantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createStockOpname,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: inventoryKeys.opnameLists(tenantId),
      })
    },
  })
}

/** Every sheet mutation returns the whole sheet with its new revision. */
function useStoreStockOpname(tenantId: string, id: string) {
  const queryClient = useQueryClient()
  return (value: StockOpname) => {
    queryClient.setQueryData(inventoryKeys.opname(tenantId, id), value)
    void queryClient.invalidateQueries({
      queryKey: inventoryKeys.opnameLists(tenantId),
    })
  }
}

function useReloadOnConflict(tenantId: string, id: string, codes: string[]) {
  const queryClient = useQueryClient()
  return (error: Error) => {
    const code = apiErrorCode(error)
    if (code && codes.includes(code))
      void queryClient.invalidateQueries({
        queryKey: inventoryKeys.opname(tenantId, id),
      })
  }
}

export function useCountStockOpnameLine(tenantId: string, id: string) {
  const store = useStoreStockOpname(tenantId, id)
  const reload = useReloadOnConflict(tenantId, id, [
    'STOCK_OPNAME_REVISION_CONFLICT',
  ])
  return useMutation({
    mutationFn: ({ ingredientId, ...input }: CountLineInput) =>
      countStockOpnameLine(id, ingredientId, input),
    onSuccess: store,
    onError: reload,
  })
}

export function useUpdateStockOpnameLine(tenantId: string, id: string) {
  const store = useStoreStockOpname(tenantId, id)
  return useMutation({
    mutationFn: ({ ingredientId, ...input }: UpdateLineInput) =>
      updateStockOpnameLine(id, ingredientId, input),
    onSuccess: store,
  })
}

export function useCancelStockOpname(tenantId: string, id: string) {
  const store = useStoreStockOpname(tenantId, id)
  return useMutation({
    mutationFn: (expectedRevision: number) =>
      cancelStockOpname(id, expectedRevision),
    onSuccess: store,
  })
}

export function usePostStockOpname(tenantId: string, id: string) {
  const queryClient = useQueryClient()
  const store = useStoreStockOpname(tenantId, id)
  const reload = useReloadOnConflict(tenantId, id, [
    'STOCK_OPNAME_REVISION_CONFLICT',
    'OPNAME_STOCK_CHANGED',
  ])
  return useMutation({
    mutationFn: (expectedRevision: number) =>
      postStockOpname(id, expectedRevision),
    onSuccess: (value) => {
      store(value)
      // Posting moves stock, so menus, reports and inventory all change.
      void queryClient.invalidateQueries({
        queryKey: inventoryKeys.tenant(tenantId),
      })
    },
    onError: reload,
  })
}
