import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role !== 'owner') throw redirect({ to: '/app' })
    return result
  },
  component: DashboardLayout,
})

function DashboardLayout() {
  const { host, session } = Route.useRouteContext()
  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <Outlet />
    </TenantShell>
  )
}
