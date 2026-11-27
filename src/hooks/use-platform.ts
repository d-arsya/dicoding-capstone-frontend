import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createPlatformTenant,
  getPlatformAssistantTenant,
  getPlatformAssistantUsage,
  getPlatformSession,
  getPlatformTenant,
  getPlatformTenantActivity,
  getPlatformTenantSettlements,
  getPlatformTenantSummary,
  listPlatformTenantPayouts,
  listPlatformTenants,
  loginPlatform,
  logoutPlatform,
  platformAssistantKeys,
  platformSessionKeys,
  platformTenantKeys,
  recordPlatformTenantPayout,
  resetPlatformTenantOwnerCredentials,
  setPlatformTenantStatus,
  updatePlatformTenant,
  updatePlatformTenantOwner,
} from '#/lib/api/platform'
import type {
  ListPlatformTenantsInput,
  PlatformAssistantUsageInput,
  RecordPlatformTenantPayoutInput,
  ResetTenantOwnerCredentialsInput,
  UpdateTenantInput,
  UpdateTenantOwnerInput,
} from '#/lib/api/platform'

export function usePlatformSession() {
  return useQuery({
    queryKey: platformSessionKeys.current(),
    queryFn: getPlatformSession,
    retry: false,
  })
}

export function usePlatformLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      loginPlatform(input.email, input.password),
    onSuccess: (operator) => {
      queryClient.setQueryData(platformSessionKeys.current(), operator)
    },
  })
}

export function usePlatformLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logoutPlatform,
    onSuccess: () => queryClient.clear(),
  })
}

export function usePlatformAssistantUsage(
  input: PlatformAssistantUsageInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: platformAssistantKeys.usage(input),
    queryFn: () => getPlatformAssistantUsage(input),
    placeholderData: keepPreviousData,
    enabled,
    retry: 1,
  })
}

export function usePlatformAssistantTenant(
  tenantId: string,
  input: PlatformAssistantUsageInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: platformAssistantKeys.tenant(tenantId, input),
    queryFn: () => getPlatformAssistantTenant(tenantId, input),
    enabled,
    retry: 1,
  })
}

export function usePlatformTenantSummary() {
  return useQuery({
    queryKey: platformTenantKeys.summary(),
    queryFn: getPlatformTenantSummary,
  })
}

export function usePlatformTenants(input: ListPlatformTenantsInput) {
  return useQuery({
    queryKey: platformTenantKeys.list(input),
    queryFn: () => listPlatformTenants(input),
    placeholderData: keepPreviousData,
  })
}

export function usePlatformTenant(id: string) {
  return useQuery({
    queryKey: platformTenantKeys.detail(id),
    queryFn: () => getPlatformTenant(id),
  })
}

export function usePlatformTenantActivity(
  id: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: platformTenantKeys.activity(id, page, limit),
    queryFn: () => getPlatformTenantActivity(id, page, limit),
  })
}

/** Not awaited, so dialogs close without waiting for the refetch. */
function useInvalidatePlatformTenants() {
  const queryClient = useQueryClient()
  return () =>
    void queryClient.invalidateQueries({ queryKey: platformTenantKeys.all })
}

export function useCreatePlatformTenant() {
  const invalidate = useInvalidatePlatformTenants()
  return useMutation({
    mutationFn: createPlatformTenant,
    onSuccess: invalidate,
  })
}

export function useUpdatePlatformTenant() {
  const invalidate = useInvalidatePlatformTenants()
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateTenantInput & { id: string }) =>
      updatePlatformTenant(id, input),
    onSuccess: invalidate,
  })
}

export function useUpdatePlatformTenantOwner() {
  const invalidate = useInvalidatePlatformTenants()
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateTenantOwnerInput & { id: string }) =>
      updatePlatformTenantOwner(id, input),
    onSuccess: invalidate,
  })
}

export function useResetPlatformTenantOwnerCredentials() {
  const invalidate = useInvalidatePlatformTenants()
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: ResetTenantOwnerCredentialsInput & { id: string }) =>
      resetPlatformTenantOwnerCredentials(id, input),
    onSuccess: invalidate,
  })
}

export function useSetPlatformTenantStatus() {
  const invalidate = useInvalidatePlatformTenants()
  return useMutation({
    mutationFn: (input: { id: string; status: 'active' | 'inactive' }) =>
      setPlatformTenantStatus(input.id, input.status),
    onSuccess: invalidate,
  })
}

export function usePlatformTenantSettlements(tenantId: string) {
  return useQuery({
    queryKey: platformTenantKeys.settlements(tenantId),
    queryFn: () => getPlatformTenantSettlements(tenantId),
  })
}

export function usePlatformTenantPayouts(
  tenantId: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: platformTenantKeys.payouts(tenantId, page, limit),
    queryFn: () => listPlatformTenantPayouts(tenantId, page, limit),
    placeholderData: keepPreviousData,
  })
}

export function useRecordPlatformTenantPayout(tenantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RecordPlatformTenantPayoutInput) =>
      recordPlatformTenantPayout(tenantId, input),
    onSuccess: () => {
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: platformTenantKeys.settlements(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: platformTenantKeys.detail(tenantId),
        }),
      ])
    },
  })
}
