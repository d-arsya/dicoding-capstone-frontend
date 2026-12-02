import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getRecommendationSettings,
  recommendationKeys,
  setCategoryRole,
  setMenuRecommendation,
} from '#/lib/api/recommendation'
import type {
  MenuRecommendationInput,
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
