import { createFileRoute } from '@tanstack/react-router'
import {
  ReviewsDashboardPage,
  canRelabelReviews,
} from '#/features/reviews/reviews-dashboard-page'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/reviews')({
  beforeLoad: async ({ context, location }) =>
    requireTenantSession(context.queryClient, location.href, {
      roles: ['owner', 'admin'],
    }),
  component: ReviewsRouteComponent,
})

function ReviewsRouteComponent() {
  const { host, session } = Route.useRouteContext()
  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <ReviewsDashboardPage
        tenantId={session.user.tenantId}
        canRelabel={canRelabelReviews(session.user.role)}
      />
    </TenantShell>
  )
}
