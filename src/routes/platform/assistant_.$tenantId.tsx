import { createFileRoute } from '@tanstack/react-router'
import { AssistantTenantPage } from '#/features/platform-admin/assistant/assistant-tenant-page'
import { reportSearchSchema } from '#/features/owner-dashboard/reporting-search'

export const Route = createFileRoute('/platform/assistant_/$tenantId')({
  validateSearch: reportSearchSchema,
  component: AssistantTenantRoute,
})

function AssistantTenantRoute() {
  const { tenantId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AssistantTenantPage
      tenantId={tenantId}
      search={search}
      onSearchChange={(next) => void navigate({ search: next })}
    />
  )
}
