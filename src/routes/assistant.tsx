import { createFileRoute } from '@tanstack/react-router'
import { ReportingAssistantPage } from '#/features/owner-dashboard/assistant-page'
import { reportSearchSchema } from '#/features/owner-dashboard/reporting-search'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

// Di luar /dashboard (khusus Owner) karena Admin resto juga memantau asisten.
export const Route = createFileRoute('/assistant')({
  validateSearch: reportSearchSchema,
  beforeLoad: async ({ context, location }) =>
    requireTenantSession(context.queryClient, location.href, {
      roles: ['owner', 'admin'],
    }),
  component: AssistantRouteComponent,
})

function AssistantRouteComponent() {
  const { host, session } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <ReportingAssistantPage
        tenantId={host.tenant!.id}
        timezone={host.tenant!.timezone}
        search={search}
        onSearchChange={(next) => void navigate({ search: next })}
      />
    </TenantShell>
  )
}
