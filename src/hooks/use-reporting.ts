import { useQuery } from '@tanstack/react-query'
import {
  getReportingOverview,
  listReportingShifts,
  reportingKeys,
} from '#/lib/api/reporting'
import type {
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
