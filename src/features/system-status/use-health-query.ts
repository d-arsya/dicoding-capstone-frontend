import { useQuery } from '@tanstack/react-query'
import { getHealth } from '#/lib/api/health'

export const healthQueryKey = ['system-status', 'health'] as const

export function useHealthQuery() {
  return useQuery({
    queryKey: healthQueryKey,
    queryFn: ({ signal }) => getHealth(signal),
  })
}
