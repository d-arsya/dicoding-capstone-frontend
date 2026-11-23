import { createFileRoute, redirect } from '@tanstack/react-router'
import { loginSearchSchema } from '#/features/tenant-auth/tenant-auth.schema'
import { TenantLoginPage } from '#/features/tenant-auth/tenant-login-page'
import { tenantSessionQueryOptions } from '#/lib/api/tenant'
import { getTenantRouteContext } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/login')({
  validateSearch: loginSearchSchema,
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
