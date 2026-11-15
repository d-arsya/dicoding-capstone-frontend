import { createFileRoute, redirect } from '@tanstack/react-router'
import { hostContextQueryOptions } from '#/app/host-context'
import { OrderTrackingPage } from '#/features/customer-ordering/order-tracking-page'

export const Route = createFileRoute('/orders/$orderToken')({
  beforeLoad: async ({ context }) => {
    const host = await context.queryClient.ensureQueryData(
      hostContextQueryOptions(window.location.hostname),
    )
    if (host.surface !== 'public') throw redirect({ to: '/' })
  },
  component: OrderRoute,
})

function OrderRoute() {
  const { orderToken } = Route.useParams()
  return <OrderTrackingPage orderToken={orderToken} />
}
