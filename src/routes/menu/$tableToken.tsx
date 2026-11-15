import { createFileRoute, redirect } from '@tanstack/react-router'
import { hostContextQueryOptions } from '#/app/host-context'
import { CustomerMenuPage } from '#/features/customer-ordering/customer-menu-page'

export const Route = createFileRoute('/menu/$tableToken')({
  beforeLoad: async ({ context }) => {
    const host = await context.queryClient.ensureQueryData(
      hostContextQueryOptions(window.location.hostname),
    )
    if (host.surface !== 'public') throw redirect({ to: '/' })
  },
  component: MenuRoute,
})

function MenuRoute() {
  const { tableToken } = Route.useParams()
  return <CustomerMenuPage tableToken={tableToken} />
}
