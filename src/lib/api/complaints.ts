import { apiClient, apiMutation } from './client'
import type { components } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
}

interface PaginatedEnvelope<T> {
  data: T[]
  meta: { page: number; limit: number; total: number }
}

export type ActiveComplaint = components['schemas']['ActiveComplaintDto']
export type HandledComplaint = components['schemas']['HandledComplaintDto']
export type ComplaintHistoryItem =
  components['schemas']['ComplaintHistoryItemDto']
export type ComplaintSummary =
  components['schemas']['ComplaintSummaryResponseDto']
export type ComplaintCategory = ActiveComplaint['category']
export type ComplaintStatus = HandledComplaint['status']

export type ListComplaintsParams = {
  page?: number
  pageSize?: number
  from?: string
  to?: string
  category?: ComplaintCategory
  status?: ComplaintStatus
}

export const complaintKeys = {
  all: (tenantId: string) => ['complaints', tenantId] as const,
  active: (tenantId: string) => ['complaints', tenantId, 'active'] as const,
  list: (tenantId: string, params: ListComplaintsParams) =>
    ['complaints', tenantId, 'list', params] as const,
  summary: (tenantId: string) => ['complaints', tenantId, 'summary'] as const,
}

/** Layar kasir: meja dan kategori saja; ringkasan tidak pernah dikirim ke sini. */
export async function listActiveComplaints() {
  const response = await apiClient.get<
    ApiEnvelope<components['schemas']['ActiveComplaintsResponseDto']>
  >('/api/v1/cashier/complaints')
  return response.data.data.items
}

export async function handleComplaint(id: string) {
  return apiMutation(async (csrf) => {
    const response = await apiClient.post<ApiEnvelope<HandledComplaint>>(
      `/api/v1/cashier/complaints/${encodeURIComponent(id)}/handle`,
      undefined,
      { headers: { 'X-CSRF-Token': csrf } },
    )
    return response.data.data
  })
}

export async function listComplaints(params: ListComplaintsParams = {}) {
  const response = await apiClient.get<PaginatedEnvelope<ComplaintHistoryItem>>(
    '/api/v1/complaints',
    { params },
  )
  return response.data
}

export async function getComplaintsSummary() {
  const response = await apiClient.get<ApiEnvelope<ComplaintSummary>>(
    '/api/v1/complaints/summary',
  )
  return response.data.data
}
