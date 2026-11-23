import { useQuery } from '@tanstack/react-query'
import {
  getReportingAssistant,
  getReportingOverview,
  listReportingShifts,
  reportingKeys,
} from '#/lib/api/reporting'
import type {
  ReportingAssistantInput,
  ReportingOverviewInput,
  ReportingShiftListInput,
} from '#/lib/api/reporting'

export function useReportingOverview(
  tenantId: string,
  input: ReportingOverviewInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: reportingKeys.overview(tenantId, input),
    queryFn: () => getReportingOverview(input),
    enabled,
  })
}

export function useReportingShifts(
  tenantId: string,
  input: ReportingShiftListInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: reportingKeys.shifts(tenantId, input),
    queryFn: () => listReportingShifts(input),
    enabled,
  })
}

export function useReportingAssistant(
  tenantId: string,
  input: ReportingAssistantInput,
  enabled: boolean,
) {
  return useQuery({
    queryKey: reportingKeys.assistant(tenantId, input),
    queryFn: () => getReportingAssistant(input),
    enabled,
    // Layanan AI mati atau belum dikonfigurasi tidak perlu dicoba berkali-kali.
    retry: 1,
  })
}
