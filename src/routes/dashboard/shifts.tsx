import { createFileRoute } from '@tanstack/react-router'
import { ReportingShiftPage } from '#/features/owner-dashboard/reporting-pages'
import { shiftReportSearchSchema } from '#/features/owner-dashboard/reporting-search'

export const Route = createFileRoute('/dashboard/shifts')({
  validateSearch: shiftReportSearchSchema,
  component: ShiftsRouteComponent,
})

function ShiftsRouteComponent() {
  const { host } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ReportingShiftPage
      tenantId={host.tenant!.id}
      timezone={host.tenant!.timezone}
      search={search}
      onSearchChange={(next) => void navigate({ search: next })}
    />
  )
}
