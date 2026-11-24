import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getPlatformSentimentOverview,
  getPlatformSentimentTenant,
  platformSentimentKeys,
  reloadPlatformSentimentModel,
} from '#/lib/api/platform-sentiment'

export function usePlatformSentimentOverview(days = 30) {
  return useQuery({
    queryKey: platformSentimentKeys.overview(days),
    queryFn: () => getPlatformSentimentOverview(days),
  })
}

export function usePlatformSentimentTenant(tenantId: string, days = 30) {
  return useQuery({
    queryKey: platformSentimentKeys.tenant(tenantId, days),
    queryFn: () => getPlatformSentimentTenant(tenantId, days),
    enabled: Boolean(tenantId),
  })
}

export function useReloadPlatformSentimentModel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reloadPlatformSentimentModel,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: platformSentimentKeys.all,
      })
    },
  })
}
