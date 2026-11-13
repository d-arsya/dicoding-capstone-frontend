import { createFileRoute } from '@tanstack/react-router'
import { TenantHomePage } from '#/features/tenant-auth/tenant-home-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/app')({
  beforeLoad: ({ context, location }) =>
    requireTenantSession(context.queryClient, location.href),
  component: AppRoute,
})

function AppRoute() {
  const { host, session } = Route.useRouteContext()
  return <TenantHomePage host={host} session={session} />
}
