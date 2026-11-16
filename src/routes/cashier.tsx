import { createFileRoute, redirect } from '@tanstack/react-router'
import { CashierOrdersPage } from '#/features/cashier/cashier-orders-page'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/cashier')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role !== 'cashier') {
      throw redirect({ to: '/app' })
    }
    return result
  },
  component: CashierRoute,
})

function CashierRoute() {
  const { host, session } = Route.useRouteContext()
  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <CashierOrdersPage
        tenantId={session.user.tenantId}
        tenantName={host.tenant!.name}
        displayName={session.user.displayName}
      />
    </TenantShell>
  )
}
