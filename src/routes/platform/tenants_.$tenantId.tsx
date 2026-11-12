import { createFileRoute } from '@tanstack/react-router'
import { TenantDetailPage } from '#/features/platform-admin/tenants/tenant-detail-page'

export const Route = createFileRoute('/platform/tenants_/$tenantId')({
  component: TenantDetailRouteComponent,
})

function TenantDetailRouteComponent() {
  const { tenantId } = Route.useParams()
  return <TenantDetailPage tenantId={tenantId} />
}

