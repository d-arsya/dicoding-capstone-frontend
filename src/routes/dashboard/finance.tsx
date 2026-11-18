import { createFileRoute } from '@tanstack/react-router'
import { ReportingFinancePage } from '#/features/owner-dashboard/reporting-pages'
import { reportSearchSchema } from '#/features/owner-dashboard/reporting-search'

export const Route = createFileRoute('/dashboard/finance')({
  validateSearch: reportSearchSchema,
  component: FinanceRouteComponent,
})

function FinanceRouteComponent() {
  const { host } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ReportingFinancePage
      tenantId={host.tenant!.id}
      timezone={host.tenant!.timezone}
      search={search}
      onSearchChange={(next) => void navigate({ search: next })}
    />
  )
}
