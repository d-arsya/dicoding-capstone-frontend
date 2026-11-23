import { apiClient } from './client'
import type { QueryOf } from './client'
import type { components, operations } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
  meta: ApiMeta | null
}

export interface ApiMeta {
  page: number
  limit: number
  total: number
}

export type ReportingOverview =
  components['schemas']['ReportingOverviewResponseDto']
export type ReportingShift = components['schemas']['ReportingShiftDto']
export type ReportingAssistant =
  components['schemas']['ReportingAssistantResponseDto']
export type ReportingAssistantInput = QueryOf<
  operations['getReportingAssistant']
>
export type ReportingOverviewInput = QueryOf<operations['getReportingOverview']>
export type ReportingShiftListInput = QueryOf<operations['listReportingShifts']>

export const reportingKeys = {
  all: (tenantId: string) => ['tenant', tenantId, 'reporting'] as const,
  overview: (tenantId: string, input: ReportingOverviewInput) =>
    [...reportingKeys.all(tenantId), 'overview', input] as const,
  shifts: (tenantId: string, input: ReportingShiftListInput) =>
    [...reportingKeys.all(tenantId), 'shifts', input] as const,
  assistant: (tenantId: string, input: ReportingAssistantInput) =>
    [...reportingKeys.all(tenantId), 'assistant', input] as const,
}

export async function getReportingAssistant(input: ReportingAssistantInput) {
  const response = await apiClient.get<ApiEnvelope<ReportingAssistant>>(
    '/api/v1/reports/assistant',
    { params: input },
  )
  return response.data.data
}

export async function getReportingOverview(input: ReportingOverviewInput) {
  const response = await apiClient.get<ApiEnvelope<ReportingOverview>>(
    '/api/v1/reports/overview',
    { params: input },
  )
  return response.data.data
}

export async function listReportingShifts(input: ReportingShiftListInput) {
  const response = await apiClient.get<ApiEnvelope<ReportingShift[]>>(
    '/api/v1/reports/shifts',
    { params: input },
  )
  return {
    items: response.data.data,
    meta: response.data.meta ?? { page: 1, limit: 20, total: 0 },
  }
}
