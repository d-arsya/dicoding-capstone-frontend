import { createFileRoute } from '@tanstack/react-router'
import { ReceiptPage } from '#/features/cashier/receipt-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/receipt/$orderId')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
      { roles: ['cashier'] },
    )
    return result
  },
  component: ReceiptRoute,
})

function ReceiptRoute() {
  const { orderId } = Route.useParams()
  const { session } = Route.useRouteContext()
  return <ReceiptPage tenantId={session.user.tenantId} orderId={orderId} />
}
