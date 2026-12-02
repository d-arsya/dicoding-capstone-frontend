import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getCashierRecommendations,
  getPublicRecommendations,
  getRecommendationSettings,
  recommendationKeys,
  recordRecommendationEvents,
  setCategoryRole,
  setMenuRecommendation,
} from '#/lib/api/recommendation'
import type {
  MenuRecommendationInput,
  PublicRecommendationParams,
  RecommendationEvent,
  RecommendationRole,
} from '#/lib/api/recommendation'

export function useRecommendationSettings(tenantId: string) {
  return useQuery({
    queryKey: recommendationKeys.settings(tenantId),
    queryFn: getRecommendationSettings,
  })
}

/** Respons berisi seluruh pengaturan terbaru, jadi cache langsung diganti. */
export function useSetCategoryRole(tenantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { categoryId: string; role: RecommendationRole }) =>
      setCategoryRole(input.categoryId, input.role),
    onSuccess: (settings) =>
      queryClient.setQueryData(recommendationKeys.settings(tenantId), settings),
  })
}

export function useSetMenuRecommendation(tenantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { menuItemId: string } & MenuRecommendationInput) =>
      setMenuRecommendation(input.menuItemId, {
        featured: input.featured,
        companionIds: input.companionIds,
      }),
    onSuccess: (settings) =>
      queryClient.setQueryData(recommendationKeys.settings(tenantId), settings),
  })
}

/** Rekomendasi di halaman menu QR; gagal dimuat berarti bagiannya tidak tampil. */
export function usePublicRecommendations(
  tableToken: string,
  params: PublicRecommendationParams,
  enabled = true,
) {
  return useQuery({
    queryKey: recommendationKeys.publicList(tableToken, params),
    queryFn: () => getPublicRecommendations(tableToken, params),
    enabled,
    staleTime: 60_000,
    retry: false,
  })
}

/** Event pengukuran; gagal kirim diabaikan agar tidak mengganggu pemesanan. */
export function useRecordRecommendationEvents(tableToken: string) {
  return useMutation({
    mutationFn: (events: RecommendationEvent[]) =>
      recordRecommendationEvents(tableToken, events),
    retry: false,
  })
}

export function useCashierRecommendations(
  tenantId: string,
  cart: string[],
  enabled = true,
) {
  return useQuery({
    queryKey: recommendationKeys.cashier(tenantId, cart),
    queryFn: () => getCashierRecommendations(cart),
    enabled,
    staleTime: 60_000,
    retry: false,
  })
}
