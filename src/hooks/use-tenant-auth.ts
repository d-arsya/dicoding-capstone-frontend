import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  changeTenantPassword,
  loginTenant,
  logoutTenant,
  tenantSessionKeys,
} from '#/lib/api/tenant'

export function useTenantLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      loginTenant(input.email, input.password),
    onSuccess: (session) => {
      queryClient.setQueryData(
        tenantSessionKeys.current(window.location.hostname),
        session,
      )
    },
  })
}

export function useChangeTenantPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      changeTenantPassword(input.currentPassword, input.newPassword),
    // The backend ends every session after a password change.
    onSuccess: () => queryClient.clear(),
  })
}

export function useTenantLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logoutTenant,
    onSuccess: () => queryClient.clear(),
  })
}
