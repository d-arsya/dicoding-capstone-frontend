import { apiClient, apiMutation, clearApiSessionState } from './client'

interface ApiEnvelope<T> {
  data: T
}

export interface PlatformOperator {
  email: string
}

export type TenantStatus = 'pending' | 'active' | 'inactive'

export interface PlatformTenant {
  id: string
  name: string
  slug: string
  hostname: string
  status: TenantStatus
  city: string
  timezone: string
  qrBaseUrl: string
  orderExpiryMinutes: number
  createdAt: string
  updatedAt: string
}

export interface CreateTenantInput {
  name: string
  slug: string
  hostname: string
  city: string
  timezone: string
  qrBaseUrl: string
  orderExpiryMinutes: number
  ownerEmail: string
  ownerDisplayName: string
  ownerPassword: string
  ownerPin: string
}

export async function getPlatformSession() {
  const response = await apiClient.get<
    ApiEnvelope<{ operator: PlatformOperator }>
  >('/api/v1/platform/me')
  return response.data.data.operator
}

export async function loginPlatform(email: string, password: string) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<{ operator: PlatformOperator }>>(
      '/api/v1/platform/login',
      { email, password },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data.operator
}

export async function logoutPlatform() {
  await apiMutation((csrf) =>
    apiClient.post(
      '/api/v1/platform/logout',
      {},
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  clearApiSessionState()
}

export async function listPlatformTenants() {
  const response = await apiClient.get<ApiEnvelope<PlatformTenant[]>>(
    '/api/v1/platform/tenants',
  )
  return response.data.data
}

export async function createPlatformTenant(input: CreateTenantInput) {
  const response = await apiMutation((csrf) =>
    apiClient.post<
      ApiEnvelope<{
        tenant: PlatformTenant
        owner: {
          id: string
          email: string
          displayName: string
          mustChangePassword: boolean
        }
      }>
    >('/api/v1/platform/tenants', input, {
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
  return response.data.data
}

export async function setPlatformTenantStatus(
  id: string,
  status: 'active' | 'inactive',
) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<PlatformTenant>>(
      `/api/v1/platform/tenants/${id}/${status === 'active' ? 'activate' : 'deactivate'}`,
      {},
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}
