import axios from 'axios'
import { apiClient, apiMutation, clearApiSessionState } from './client'

interface ApiEnvelope<T> {
  data: T
  meta: ApiMeta | null
}

export interface ApiMeta {
  page: number
  limit: number
  total: number
}

export interface PlatformOperator {
  email: string
}

export type TenantStatus = 'pending' | 'active' | 'inactive'

export interface PlatformTenantOwner {
  id: string
  email: string
  displayName: string
  status: 'active' | 'disabled'
  mustChangePassword: boolean
}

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
  owner: PlatformTenantOwner | null
  createdAt: string
  updatedAt: string
}

export interface PlatformTenantSummary {
  total: number
  active: number
  pending: number
  inactive: number
  cities: string[]
}

export interface PlatformTenantActivity {
  id: string
  operatorEmail: string
  action: string
  requestId: string | null
  metadata: Record<string, unknown>
  createdAt: string
}

export interface ListPlatformTenantsInput {
  page: number
  limit: number
  search?: string
  status?: TenantStatus
  city?: string
  sort: 'newest' | 'name'
}

export interface PaginatedData<T> {
  items: T[]
  meta: ApiMeta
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

export type UpdateTenantInput = Pick<
  PlatformTenant,
  | 'name'
  | 'slug'
  | 'hostname'
  | 'city'
  | 'timezone'
  | 'qrBaseUrl'
  | 'orderExpiryMinutes'
>

export interface UpdateTenantOwnerInput {
  displayName: string
  email: string
}

export interface ResetTenantOwnerCredentialsInput {
  password: string
  pin: string
}

export const platformTenantKeys = {
  all: ['platform-tenants'] as const,
  lists: () => [...platformTenantKeys.all, 'list'] as const,
  list: (input: ListPlatformTenantsInput) =>
    [...platformTenantKeys.lists(), input] as const,
  summary: () => [...platformTenantKeys.all, 'summary'] as const,
  details: () => [...platformTenantKeys.all, 'detail'] as const,
  detail: (id: string) => [...platformTenantKeys.details(), id] as const,
  activity: (id: string, page: number, limit: number) =>
    [...platformTenantKeys.detail(id), 'activity', { page, limit }] as const,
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

export async function listPlatformTenants(
  input: ListPlatformTenantsInput,
): Promise<PaginatedData<PlatformTenant>> {
  const response = await apiClient.get<ApiEnvelope<PlatformTenant[]>>(
    '/api/v1/platform/tenants',
    { params: input },
  )
  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page: input.page,
      limit: input.limit,
      total: response.data.data.length,
    },
  }
}

export async function getPlatformTenantSummary() {
  const response = await apiClient.get<ApiEnvelope<PlatformTenantSummary>>(
    '/api/v1/platform/tenants/summary',
  )
  return response.data.data
}

export async function getPlatformTenant(id: string) {
  const response = await apiClient.get<ApiEnvelope<PlatformTenant>>(
    `/api/v1/platform/tenants/${id}`,
  )
  return response.data.data
}

export async function getPlatformTenantActivity(
  id: string,
  page: number,
  limit: number,
): Promise<PaginatedData<PlatformTenantActivity>> {
  const response = await apiClient.get<ApiEnvelope<PlatformTenantActivity[]>>(
    `/api/v1/platform/tenants/${id}/activity`,
    {
      params: { page, limit },
    },
  )
  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page,
      limit,
      total: response.data.data.length,
    },
  }
}

export async function createPlatformTenant(input: CreateTenantInput) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<PlatformTenant>>(
      '/api/v1/platform/tenants',
      input,
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function updatePlatformTenant(
  id: string,
  input: UpdateTenantInput,
) {
  const response = await apiMutation((csrf) =>
    apiClient.patch<ApiEnvelope<PlatformTenant>>(
      `/api/v1/platform/tenants/${id}`,
      input,
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function updatePlatformTenantOwner(
  id: string,
  input: UpdateTenantOwnerInput,
) {
  const response = await apiMutation((csrf) =>
    apiClient.patch<ApiEnvelope<PlatformTenant>>(
      `/api/v1/platform/tenants/${id}/owner`,
      input,
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function resetPlatformTenantOwnerCredentials(
  id: string,
  input: ResetTenantOwnerCredentialsInput,
) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<PlatformTenant>>(
      `/api/v1/platform/tenants/${id}/owner/reset-credentials`,
      input,
      { headers: { 'X-CSRF-Token': csrf } },
    ),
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

export function platformApiErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (!axios.isAxiosError(error)) return fallback
  const body = error.response?.data as
    { error?: { message?: string } | string; message?: string } | undefined
  if (typeof body?.error === 'object' && body.error.message) {
    return body.error.message
  }
  if (typeof body?.error === 'string') return body.error
  return body?.message ?? fallback
}
