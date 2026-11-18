import { createFileRoute } from '@tanstack/react-router'
import { ReportingDashboardPage } from '#/features/owner-dashboard/reporting-pages'
import { reportSearchSchema } from '#/features/owner-dashboard/reporting-search'

export const Route = createFileRoute('/dashboard/')({
  validateSearch: reportSearchSchema,
  component: DashboardRouteComponent,
})

function DashboardRouteComponent() {
  const { host } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <ReportingDashboardPage
      tenantId={host.tenant!.id}
      timezone={host.tenant!.timezone}
      search={search}
      onSearchChange={(next) => void navigate({ search: next })}
    />
  )
}
