import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { hostContextQueryOptions } from '#/app/host-context'
import type { HostContextData } from '#/app/host-context'
import { tenantSessionQueryOptions } from '#/lib/api/tenant'
import type { TenantRole, TenantSession } from '#/lib/api/tenant'
import {
  getTenantRouteContext,
  requireRole,
  requireTenantSession,
  sanitizeTenantRedirect,
} from './tenant-route-guards'

const hostname = 'banyubening.tumbass.localhost'
const host: HostContextData = {
  surface: 'tenant',
  hostname,
  tenant: {
    id: 'tenant-1',
    name: 'Banyu Bening',
    slug: 'banyubening',
    city: 'Jakarta',
    timezone: 'Asia/Jakarta',
  },
}

function session(role: TenantRole, mustChangePassword = false): TenantSession {
  return {
    user: {
      id: 'staff-1',
      tenantId: 'tenant-1',
      email: 'staff@example.test',
      displayName: 'Staff',
      role,
      status: 'active',
      mustChangePassword,
    },
  }
}

function cachedContext(
  surface: HostContextData['surface'] = 'tenant',
  currentSession: TenantSession | null = null,
) {
  vi.stubGlobal('window', { location: { hostname } })
  const queryClient = new QueryClient()
  queryClient.setQueryData(hostContextQueryOptions(hostname).queryKey, {
    ...host,
    surface,
    tenant: surface === 'tenant' ? host.tenant : null,
  })
  queryClient.setQueryData(
    tenantSessionQueryOptions(hostname).queryKey,
    currentSession,
  )
  return queryClient
}

afterEach(() => vi.unstubAllGlobals())

describe('tenant route guards', () => {
  it('keeps a safe deep link for login and rejects external redirects', async () => {
    const queryClient = cachedContext()

    await expect(
      requireTenantSession(queryClient, '/reviews?status=pending'),
    ).rejects.toMatchObject({
      options: {
        to: '/login',
        search: { redirect: '/reviews?status=pending' },
      },
    })
    expect(sanitizeTenantRedirect('/reviews?status=pending')).toBe(
      '/reviews?status=pending',
    )
    for (const unsafe of [
      'https://evil.example.test/phish',
      '//evil.example.test/phish',
      '',
      null,
    ]) {
      expect(sanitizeTenantRedirect(unsafe)).toBe('/app')
    }
  })

  it.each([
    ['one backslash', '/\\evil.example.test/phish'],
    ['two backslashes', '/\\\\evil.example.test/phish'],
    ['tab', '/\t/evil.example.test/phish'],
    ['carriage return', '/\r/evil.example.test/phish'],
    ['line feed', '/\n/evil.example.test/phish'],
  ])('rejects %s in a login redirect', (_case, value) => {
    expect(sanitizeTenantRedirect(value)).toBe('/app')
  })

  it('keeps ordinary local paths, queries, and fragments', () => {
    for (const path of [
      '/',
      '/app',
      '/reviews?status=pending',
      '/app#orders',
    ]) {
      expect(sanitizeTenantRedirect(path)).toBe(path)
    }
  })

  it.each([
    ['public', '/'],
    ['platform', '/platform'],
  ] as const)(
    'keeps the %s surface out of tenant routes',
    async (surface, to) => {
      const queryClient = cachedContext(surface)

      await expect(getTenantRouteContext(queryClient)).rejects.toMatchObject({
        options: { to },
      })
      await expect(
        requireTenantSession(queryClient, '/reviews'),
      ).rejects.toMatchObject({ options: { to } })
    },
  )

  it('allows a matching tenant role and denies another role', async () => {
    const owner = session('owner')
    const queryClient = cachedContext('tenant', owner)

    await expect(
      requireTenantSession(queryClient, '/dashboard', { roles: ['owner'] }),
    ).resolves.toEqual({ host, session: owner })
    await expect(
      requireTenantSession(queryClient, '/cashier', { roles: ['cashier'] }),
    ).rejects.toMatchObject({ options: { to: '/app' } })
    await expect(
      requireTenantSession(queryClient, '/reviews', {
        roles: ['owner', 'admin'],
      }),
    ).resolves.toEqual({ host, session: owner })
    const cashier = session('cashier')
    const cashierClient = cachedContext('tenant', cashier)
    await expect(
      requireTenantSession(cashierClient, '/staff', {
        roles: ['owner', 'admin'],
      }),
    ).rejects.toMatchObject({ options: { to: '/app' } })
    expect(() =>
      requireRole(owner, ['admin'], '/inventory/warehouse'),
    ).toThrow()
    try {
      requireRole(owner, ['admin'], '/inventory/warehouse')
    } catch (error) {
      expect(error).toMatchObject({
        options: { to: '/inventory/warehouse' },
      })
    }
  })

  it('routes forced password changes before role checks', async () => {
    const changing = session('cashier', true)
    const queryClient = cachedContext('tenant', changing)

    await expect(
      requireTenantSession(queryClient, '/dashboard', { roles: ['owner'] }),
    ).rejects.toMatchObject({ options: { to: '/change-password' } })
    await expect(
      requireTenantSession(queryClient, '/change-password', {
        allowPasswordChange: true,
      }),
    ).resolves.toEqual({ host, session: changing })
  })
})
