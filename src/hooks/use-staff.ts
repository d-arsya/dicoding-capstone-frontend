import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createTenantStaff,
  listTenantStaff,
  resetTenantStaffPassword,
  resetTenantStaffPin,
  tenantStaffKeys,
  updateTenantStaff,
} from '#/lib/api/tenant'
import type { StaffListInput, UpdateStaffInput } from '#/lib/api/tenant'

export function useStaffAccounts(tenantId: string, input: StaffListInput) {
  return useQuery({
    queryKey: tenantStaffKeys.list(tenantId, input),
    queryFn: () => listTenantStaff(input),
  })
}

function useInvalidateStaff(tenantId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: tenantStaffKeys.all(tenantId) })
}

export function useCreateStaffAccount(tenantId: string) {
  const invalidate = useInvalidateStaff(tenantId)
  return useMutation({ mutationFn: createTenantStaff, onSuccess: invalidate })
}

export function useUpdateStaffAccount(tenantId: string) {
  const invalidate = useInvalidateStaff(tenantId)
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateStaffInput & { id: string }) =>
      updateTenantStaff(id, input),
    onSuccess: invalidate,
  })
}

export function useResetStaffPassword() {
  return useMutation({
    mutationFn: (input: { id: string; password: string }) =>
      resetTenantStaffPassword(input.id, input.password),
  })
}

export function useResetStaffPin() {
  return useMutation({
    mutationFn: (input: { id: string; pin: string }) =>
      resetTenantStaffPin(input.id, input.pin),
  })
}
