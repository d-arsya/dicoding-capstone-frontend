import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createTable,
  listTables,
  masterDataKeys,
  rotateTableToken,
  updateTable,
} from '#/lib/api/master-data'
import type { ListInput, TableUpdateInput } from '#/lib/api/master-data'

export function useTables(tenantId: string, input: ListInput) {
  return useQuery({
    queryKey: masterDataKeys.tables(tenantId, input),
    queryFn: () => listTables(input),
  })
}

function useInvalidateTables(tenantId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({
      queryKey: masterDataKeys.tableLists(tenantId),
    })
}

export function useCreateTable(tenantId: string) {
  const invalidate = useInvalidateTables(tenantId)
  return useMutation({ mutationFn: createTable, onSuccess: invalidate })
}

export function useUpdateTable(tenantId: string) {
  const invalidate = useInvalidateTables(tenantId)
  return useMutation({
    mutationFn: ({ id, ...input }: TableUpdateInput & { id: string }) =>
      updateTable(id, input),
    onSuccess: invalidate,
  })
}

export function useRotateTableToken(tenantId: string) {
  const invalidate = useInvalidateTables(tenantId)
  return useMutation({ mutationFn: rotateTableToken, onSuccess: invalidate })
}
