import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelPurchase,
  createIngredient,
  createPurchase,
  getIngredient,
  getInventoryForecast,
  getMenuRecipe,
  getPurchase,
  inventoryKeys,
  listIngredients,
  listPurchases,
  listStockBatches,
  listStockLedger,
  receivePurchase,
  replaceMenuRecipe,
  updateIngredient,
  updatePurchase,
} from '#/lib/api/inventory'
import type {
  IngredientListInput,
  IngredientUpdateInput,
  MenuRecipeInput,
  PurchaseInput,
  PurchaseListInput,
  StockBatchListInput,
  StockLedgerListInput,
} from '#/lib/api/inventory'
import { apiErrorCode } from '#/lib/api/errors'
import { listMenuItems, masterDataKeys } from '#/lib/api/master-data'

export function useIngredients(
  tenantId: string,
  input: IngredientListInput,
  enabled = true,
) {
  return useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, input),
    queryFn: () => listIngredients(input),
    enabled,
  })
}

export function useIngredient(tenantId: string, id: string) {
  return useQuery({
    queryKey: inventoryKeys.ingredient(tenantId, id),
    queryFn: () => getIngredient(id),
  })
}

export function useStockBatches(tenantId: string, input: StockBatchListInput) {
  return useQuery({
    queryKey: inventoryKeys.batches(tenantId, input),
    queryFn: () => listStockBatches(input),
  })
}

export function useStockLedger(tenantId: string, input: StockLedgerListInput) {
  return useQuery({
    queryKey: inventoryKeys.ledger(tenantId, input),
    queryFn: () => listStockLedger(input),
  })
}

function useInvalidateIngredients(tenantId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({
      queryKey: inventoryKeys.ingredientLists(tenantId),
    })
}

export function useCreateIngredient(tenantId: string) {
  const invalidate = useInvalidateIngredients(tenantId)
  return useMutation({ mutationFn: createIngredient, onSuccess: invalidate })
}

export function useUpdateIngredient(tenantId: string) {
  const invalidate = useInvalidateIngredients(tenantId)
  return useMutation({
    mutationFn: ({ id, ...input }: IngredientUpdateInput & { id: string }) =>
      updateIngredient(id, input),
    onSuccess: invalidate,
  })
}

export function usePurchases(tenantId: string, input: PurchaseListInput) {
  return useQuery({
    queryKey: inventoryKeys.purchases(tenantId, input),
    queryFn: () => listPurchases(input),
  })
}

export function usePurchase(tenantId: string, id: string) {
  return useQuery({
    queryKey: inventoryKeys.purchase(tenantId, id),
    queryFn: () => getPurchase(id),
  })
}

function useInvalidatePurchase(tenantId: string) {
  const queryClient = useQueryClient()
  return (purchaseId: string) =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.purchase(tenantId, purchaseId),
      }),
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.purchaseLists(tenantId),
      }),
    ])
}

export function useCreatePurchase(tenantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createPurchase,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.purchaseLists(tenantId),
      }),
  })
}

export function useUpdatePurchase(tenantId: string) {
  const invalidate = useInvalidatePurchase(tenantId)
  return useMutation({
    mutationFn: ({ id, ...input }: PurchaseInput & { id: string }) =>
      updatePurchase(id, input),
    onSuccess: (saved) => invalidate(saved.id),
  })
}

export function useCancelPurchase(tenantId: string, purchaseId: string) {
  const invalidate = useInvalidatePurchase(tenantId)
  return useMutation({
    mutationFn: () => cancelPurchase(purchaseId),
    onSuccess: () => invalidate(purchaseId),
  })
}

/** `receivedAt` must stay the same across retries: it keys the idempotency key. */
export function useReceivePurchase(tenantId: string, purchaseId: string) {
  const queryClient = useQueryClient()
  const invalidate = useInvalidatePurchase(tenantId)
  return useMutation({
    mutationFn: (receivedAt: string) => receivePurchase(purchaseId, receivedAt),
    onSuccess: () =>
      Promise.all([
        invalidate(purchaseId),
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: masterDataKeys.menuLists(tenantId),
        }),
      ]),
  })
}

export function useRecipeMenus(tenantId: string, enabled: boolean) {
  const input = { page: 1, limit: 100 }
  return useQuery({
    queryKey: masterDataKeys.menus(tenantId, input),
    queryFn: () => listMenuItems(input),
    enabled,
  })
}

export function useMenuRecipe(
  tenantId: string,
  menuItemId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: inventoryKeys.recipe(tenantId, menuItemId),
    queryFn: () => getMenuRecipe(menuItemId),
    enabled,
  })
}

export function useInventoryForecast(tenantId: string, horizonDays = 7) {
  return useQuery({
    queryKey: inventoryKeys.forecast(tenantId, horizonDays),
    queryFn: () => getInventoryForecast(horizonDays),
  })
}

export function useReplaceMenuRecipe(tenantId: string, menuItemId: string) {
  const queryClient = useQueryClient()
  const recipeKey = inventoryKeys.recipe(tenantId, menuItemId)
  return useMutation({
    mutationFn: (input: MenuRecipeInput) =>
      replaceMenuRecipe(menuItemId, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: recipeKey }),
        queryClient.invalidateQueries({
          queryKey: masterDataKeys.menuLists(tenantId),
        }),
      ]),
    onError: (error) => {
      // Never overwrite a newer revision; reload it for the admin instead.
      if (apiErrorCode(error) === 'BOM_REVISION_CONFLICT')
        void queryClient.invalidateQueries({ queryKey: recipeKey })
    },
  })
}
