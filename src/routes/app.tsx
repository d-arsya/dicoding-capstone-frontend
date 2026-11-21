import { createFileRoute, redirect } from '@tanstack/react-router'
import { TenantHomePage } from '#/features/tenant-auth/tenant-home-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/app')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role === 'owner') {
      throw redirect({ to: '/dashboard' })
    }
    return result
  },
  component: AppRoute,
})

function AppRoute() {
  const { host, session } = Route.useRouteContext()
  return <TenantHomePage host={host} session={session} />
}
