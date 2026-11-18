import axios from 'axios'
import { apiClient } from './client'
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

type Query<T> = T extends { parameters: { query?: infer Params } }
  ? NonNullable<Params>
  : never

export type ReportingOverview =
  components['schemas']['ReportingOverviewResponseDto']
export type ReportingShift = components['schemas']['ReportingShiftDto']
export type ReportingOverviewInput = Query<operations['getReportingOverview']>
export type ReportingShiftListInput = Query<operations['listReportingShifts']>

export const reportingKeys = {
  all: (tenantId: string) => ['tenant', tenantId, 'reporting'] as const,
  overview: (tenantId: string, input: ReportingOverviewInput) =>
    [...reportingKeys.all(tenantId), 'overview', input] as const,
  shifts: (tenantId: string, input: ReportingShiftListInput) =>
    [...reportingKeys.all(tenantId), 'shifts', input] as const,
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

export function reportingApiError(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error))
    return error instanceof Error ? error.message : fallback
  const body = error.response?.data as
    { error?: { message?: string }; message?: string } | undefined
  return body?.error?.message || body?.message || fallback
}
