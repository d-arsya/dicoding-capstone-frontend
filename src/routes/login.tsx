import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { TenantLoginPage } from '#/features/tenant-auth/tenant-login-page'
import { tenantSessionQueryOptions } from '#/lib/api/tenant'
import {
  getTenantRouteContext,
  sanitizeTenantRedirect,
} from '#/lib/auth/tenant-route-guards'

const loginSearchSchema = z.object({
  redirect: z.unknown().transform(sanitizeTenantRedirect),
  changed: z
    .union([z.literal(true), z.literal('true')])
    .transform(() => true as const)
    .optional()
    .catch(undefined),
})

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
