import { createFileRoute, redirect } from '@tanstack/react-router'
import { TenantLoginPage } from '#/features/tenant-auth/tenant-login-page'
import { tenantSessionQueryOptions } from '#/lib/api/tenant'
import {
  getTenantRouteContext,
  sanitizeTenantRedirect,
} from '#/lib/auth/tenant-route-guards'

interface LoginSearch {
  redirect: string
  changed?: boolean | undefined
}

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: sanitizeTenantRedirect(search.redirect),
    changed: search.changed === true || search.changed === 'true' || undefined,
  }),
  beforeLoad: async ({ context, search }) => {
    const { hostname } = await getTenantRouteContext(context.queryClient)
    const session = await context.queryClient.ensureQueryData(
      tenantSessionQueryOptions(hostname),
    )
    if (session) {
      throw redirect({
        to: session.user.mustChangePassword
          ? '/change-password'
          : search.redirect,
      })
    }
  },
  component: LoginRoute,
})

function LoginRoute() {
  const search = Route.useSearch()
  return (
    <TenantLoginPage redirectTo={search.redirect} changed={search.changed} />
  )
}
