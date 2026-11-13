import { createFileRoute, redirect } from '@tanstack/react-router'
import { hostContextQueryOptions } from '#/app/host-context'
import { TumbassLandingPage } from '#/features/marketing/tumbass-landing-page'
import { tenantSessionQueryOptions } from '#/lib/api/tenant'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const hostname = window.location.hostname
    const host = await context.queryClient.ensureQueryData(
      hostContextQueryOptions(hostname),
    )
    if (host.surface === 'platform') throw redirect({ to: '/platform' })
    if (host.surface === 'tenant') {
      const session = await context.queryClient.ensureQueryData(
        tenantSessionQueryOptions(hostname),
      )
      if (!session) {
        throw redirect({ to: '/login', search: { redirect: '/app' } })
      }
      throw redirect({
        to: session.user.mustChangePassword ? '/change-password' : '/app',
      })
    }
  },
  component: TumbassLandingPage,
})
