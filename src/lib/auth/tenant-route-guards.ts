import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { hostContextQueryOptions } from '#/app/host-context'
import { tenantSessionQueryOptions } from '#/lib/api/tenant'
import type { TenantRole, TenantSession } from '#/lib/api/tenant'

/** Redirects roles that may not open the route; the backend still enforces access. */
export function requireRole(
  session: TenantSession,
  roles: readonly TenantRole[],
  fallback: '/app' | '/inventory/warehouse' = '/app',
) {
  if (!roles.includes(session.user.role)) throw redirect({ to: fallback })
}

export function sanitizeTenantRedirect(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\t\r\n]/.test(value)
  ) {
    return '/app'
  }
  return value
}

export async function getTenantRouteContext(queryClient: QueryClient) {
  const hostname = window.location.hostname
  const host = await queryClient.ensureQueryData(
    hostContextQueryOptions(hostname),
  )
  if (host.surface === 'platform') throw redirect({ to: '/platform' })
  if (host.surface !== 'tenant' || !host.tenant) throw redirect({ to: '/' })
  return { hostname, host }
}

export async function requireTenantSession(
  queryClient: QueryClient,
  locationHref: string,
  options: {
    allowPasswordChange?: boolean
    roles?: readonly TenantRole[]
  } = {},
) {
  const { hostname, host } = await getTenantRouteContext(queryClient)
  const session = await queryClient.ensureQueryData(
    tenantSessionQueryOptions(hostname),
  )
  if (!session) {
    throw redirect({
      to: '/login',
      search: { redirect: sanitizeTenantRedirect(locationHref) },
    })
  }
  if (session.user.mustChangePassword && !options.allowPasswordChange) {
    throw redirect({ to: '/change-password' })
  }
  if (options.roles) requireRole(session, options.roles)
  return { host, session }
}
