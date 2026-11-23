import { createFileRoute } from '@tanstack/react-router'
import { AssistantUsagePage } from '#/features/platform-admin/assistant/assistant-usage-page'
import { reportSearchSchema } from '#/features/owner-dashboard/reporting-search'

export const Route = createFileRoute('/platform/assistant')({
  validateSearch: reportSearchSchema,
  component: AssistantUsageRoute,
})

function AssistantUsageRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AssistantUsagePage
      search={search}
      onSearchChange={(next) => void navigate({ search: next })}
    />
  )
}
