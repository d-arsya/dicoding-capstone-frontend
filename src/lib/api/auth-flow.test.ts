import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { hostContextQueryOptions } from '#/app/host-context'
import { loginTenant, logoutTenant, tenantSessionKeys } from './tenant'
import { installApiAdapter } from '#/test/api-adapter'

let api: ReturnType<typeof installApiAdapter>

beforeEach(() => {
  api = installApiAdapter()
})
afterEach(() => api.restore())

describe('host and tenant session API boundary', () => {
  it('resolves host context through the server and namespaces cache by hostname', async () => {
    const queryClient = new QueryClient()
    const host = { surface: 'tenant', hostname: 'tenant-a.test', tenant: null }
    api.respondWith(host)
    expect(
      await queryClient.fetchQuery(hostContextQueryOptions('tenant-a.test')),
    ).toEqual(host)
    expect(api.calls[0]?.url).toBe('/api/v1/public/host-context')
    expect(hostContextQueryOptions('tenant-a.test').queryKey).not.toEqual(
      hostContextQueryOptions('tenant-b.test').queryKey,
    )
    expect(tenantSessionKeys.current('tenant-a.test')).not.toEqual(
      tenantSessionKeys.current('tenant-b.test'),
    )
  })

  it('does not treat an unknown host as a tenant', async () => {
    api.rejectWith(404, { error: { code: 'UNKNOWN_FRONTEND_HOST' } })
    await expect(
      new QueryClient().fetchQuery(hostContextQueryOptions('unknown.test')),
    ).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('uses CSRF for login/logout and clears the token after logout', async () => {
    const identity = {
      user: {
        id: 'staff-1',
        tenantId: 'tenant-a',
        email: 'admin@example.test',
        displayName: 'Admin',
        role: 'admin',
        status: 'active',
        mustChangePassword: false,
      },
      session: { expiresAt: '2026-12-17T12:00:00Z' },
    }
    api.respondWith(identity)
    expect(
      await loginTenant('admin@example.test', 'password123'),
    ).toMatchObject({ user: identity.user })
    api.respondWith({})
    await logoutTenant()
    api.respondWith(identity)
    await loginTenant('admin@example.test', 'password123')

    const csrfCalls = api.calls.filter(
      (call) => call.url === '/api/v1/auth/csrf',
    )
    const mutations = api.calls.filter(
      (call) => call.url !== '/api/v1/auth/csrf',
    )
    expect(csrfCalls).toHaveLength(2)
    expect(mutations.map((call) => call.url)).toEqual([
      '/api/v1/auth/login',
      '/api/v1/auth/logout',
      '/api/v1/auth/login',
    ])
    expect(mutations[0]?.headers.get('X-CSRF-Token')).toBe('csrf-test')
    expect(mutations[1]?.headers.get('X-CSRF-Token')).toBe('csrf-test')
    expect(mutations[0]?.headers.get('X-Tenant-Id')).toBeUndefined()
  })
})
