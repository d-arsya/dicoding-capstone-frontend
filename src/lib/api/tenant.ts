import axios from 'axios'
import { queryOptions } from '@tanstack/react-query'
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

export type TenantRole = 'owner' | 'admin' | 'cashier'
export type TenantUserStatus = 'active' | 'disabled'

export interface TenantUser {
  id: string
  tenantId: string
  email: string
  displayName: string
  role: TenantRole
  status: TenantUserStatus
  mustChangePassword: boolean
}

export interface TenantSession {
  user: TenantUser
  expiresAt?: string | undefined
}

export interface StaffAccount {
  id: string
  email: string
  displayName: string
  role: Exclude<TenantRole, 'owner'>
  status: TenantUserStatus
  createdAt: string
  updatedAt: string
}

export interface StaffListInput {
  page: number
  limit: number
}

export interface StaffListResult {
  items: StaffAccount[]
  meta: ApiMeta
}

export interface CreateStaffInput {
  email: string
  displayName: string
  role: Exclude<TenantRole, 'owner'>
  password: string
  pin: string
}

export interface UpdateStaffInput {
  email?: string
  displayName?: string
  status?: TenantUserStatus
}

export const tenantSessionKeys = {
  all: ['tenant-session'] as const,
  current: (hostname: string) => [...tenantSessionKeys.all, hostname] as const,
}

export const tenantStaffKeys = {
  all: (tenantId: string) => ['tenant', tenantId, 'staff'] as const,
  list: (tenantId: string, input: StaffListInput) =>
    [...tenantStaffKeys.all(tenantId), 'list', input] as const,
}

function sessionFromResponse(data: {
  user: TenantUser
  session?: { expiresAt: string }
}): TenantSession {
  return { user: data.user, expiresAt: data.session?.expiresAt }
}

async function requestCurrentSession(): Promise<TenantSession> {
  const response = await apiClient.get<
    ApiEnvelope<{
      user: TenantUser
      session?: { expiresAt: string }
    }>
  >('/api/v1/auth/me')
  return sessionFromResponse(response.data.data)
}

async function refreshTenantSession(): Promise<TenantSession> {
  const response = await apiMutation((csrf) =>
    apiClient.post<
      ApiEnvelope<{
        user: TenantUser
        session: { expiresAt: string }
      }>
    >('/api/v1/auth/refresh', {}, { headers: { 'X-CSRF-Token': csrf } }),
  )
  return sessionFromResponse(response.data.data)
}

export async function getTenantSession(): Promise<TenantSession | null> {
  try {
    return await requestCurrentSession()
  } catch (error) {
    if (!isUnauthorized(error)) throw error
  }

  try {
    return await refreshTenantSession()
  } catch (error) {
    if (isUnauthorized(error) || isForbidden(error)) return null
    throw error
  }
}

export function tenantSessionQueryOptions(hostname: string) {
  return queryOptions({
    queryKey: tenantSessionKeys.current(hostname),
    queryFn: getTenantSession,
    retry: false,
    staleTime: 30_000,
  })
}

export async function loginTenant(email: string, password: string) {
  const response = await apiMutation((csrf) =>
    apiClient.post<
      ApiEnvelope<{
        user: TenantUser
        session: { expiresAt: string }
      }>
    >(
      '/api/v1/auth/login',
      { email, password },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return sessionFromResponse(response.data.data)
}

export async function logoutTenant() {
  await apiMutation((csrf) =>
    apiClient.post(
      '/api/v1/auth/logout',
      {},
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  clearApiSessionState()
}

export async function changeTenantPassword(
  currentPassword: string,
  newPassword: string,
) {
  await apiMutation((csrf) =>
    apiClient.post(
      '/api/v1/auth/change-password',
      { currentPassword, newPassword },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  clearApiSessionState()
}

export async function listTenantStaff(
  input: StaffListInput,
): Promise<StaffListResult> {
  const response = await apiClient.get<ApiEnvelope<StaffAccount[]>>(
    '/api/v1/staff',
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

export async function createTenantStaff(input: CreateStaffInput) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<StaffAccount>>('/api/v1/staff', input, {
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
  return response.data.data
}

export async function updateTenantStaff(id: string, input: UpdateStaffInput) {
  const response = await apiMutation((csrf) =>
    apiClient.patch<ApiEnvelope<StaffAccount>>(`/api/v1/staff/${id}`, input, {
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
  return response.data.data
}

export async function resetTenantStaffPassword(id: string, password: string) {
  await apiMutation((csrf) =>
    apiClient.post(
      `/api/v1/staff/${id}/reset-password`,
      { password },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
}

export async function resetTenantStaffPin(id: string, pin: string) {
  await apiMutation((csrf) =>
    apiClient.post(
      `/api/v1/staff/${id}/reset-pin`,
      { pin },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
}

export function tenantApiErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (!axios.isAxiosError(error)) return fallback
  const body = error.response?.data as
    | {
        error?: { code?: string; message?: string } | string
        message?: string
      }
    | undefined
  const code = typeof body?.error === 'object' ? body.error.code : undefined
  const localized: Record<string, string> = {
    INVALID_CREDENTIALS: 'Email atau kata sandi tidak valid.',
    CURRENT_PASSWORD_INVALID: 'Kata sandi saat ini tidak valid.',
    EMAIL_ALREADY_EXISTS: 'Email sudah digunakan oleh akun lain.',
    STAFF_SCOPE_FORBIDDEN:
      'Anda tidak memiliki akses untuk mengelola akun ini.',
    SESSION_REVOKED: 'Sesi sudah tidak aktif. Silakan masuk kembali.',
    PASSWORD_CHANGE_REQUIRED: 'Ganti kata sandi sementara sebelum melanjutkan.',
  }
  if (code && localized[code]) return localized[code]
  if (typeof body?.error === 'object' && body.error.message) {
    return body.error.message
  }
  if (typeof body?.error === 'string') return body.error
  return body?.message ?? fallback
}

function isUnauthorized(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401
}

function isForbidden(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 403
}
