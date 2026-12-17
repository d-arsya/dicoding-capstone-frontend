import { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { apiClient } from './client'
import { getTenantSession, installTenantSessionRefresh } from './tenant'

const user = { id: 'u1', role: 'admin' }
const calls: string[] = []
let sessionValid = false
let refreshStatus = 200

function respond(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
) {
  const response = {
    data,
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
    config,
  }
  if (status >= 400) {
    return Promise.reject(new AxiosError('fail', 'ERR', config, null, response))
  }
  return Promise.resolve(response)
}

const adapter: AxiosAdapter = (config) => {
  const url = config.url ?? ''
  calls.push(url)
  if (url === '/api/v1/auth/csrf')
    return respond(config, 200, { data: { csrfToken: 'csrf' } })
  if (url === '/api/v1/auth/refresh') {
    if (refreshStatus >= 400) return respond(config, refreshStatus, {})
    sessionValid = true
    return respond(config, 200, {
      data: { user, session: { expiresAt: '2026-11-20T00:00:00Z' } },
    })
  }
  return sessionValid
    ? respond(config, 200, { data: url })
    : respond(config, 401, {})
}

beforeAll(() => {
  apiClient.defaults.adapter = adapter
  installTenantSessionRefresh()
})

afterEach(() => {
  calls.length = 0
  sessionValid = false
  refreshStatus = 200
  vi.unstubAllGlobals()
})

describe('tenant session refresh', () => {
  it('refreshes once for concurrent 401s and retries each request', async () => {
    const [orders, stock] = await Promise.all([
      apiClient.get('/api/v1/orders'),
      apiClient.get('/api/v1/ingredients'),
    ])
    expect(orders.data.data).toBe('/api/v1/orders')
    expect(stock.data.data).toBe('/api/v1/ingredients')
    expect(calls.filter((url) => url === '/api/v1/auth/refresh')).toHaveLength(
      1,
    )
  })

  it('does not refresh for auth, public or platform paths', async () => {
    await expect(apiClient.get('/api/v1/public/host-context')).rejects.toThrow()
    await expect(apiClient.get('/api/v1/platform/tenants')).rejects.toThrow()
    expect(calls).not.toContain('/api/v1/auth/refresh')
  })

  it('sends the user to login when refresh fails', async () => {
    refreshStatus = 401
    const assign = vi.fn()
    vi.stubGlobal('window', {
      location: { pathname: '/cashier', search: '?tab=queue', assign },
    })
    await expect(apiClient.get('/api/v1/orders')).rejects.toThrow()
    expect(assign).toHaveBeenCalledWith(
      `/login?redirect=${encodeURIComponent('/cashier?tab=queue')}`,
    )
  })

  it('returns null instead of crashing routes when refresh is rate-limited', async () => {
    refreshStatus = 429
    await expect(getTenantSession()).resolves.toBeNull()
  })

  it('rethrows unexpected server errors during session refresh', async () => {
    refreshStatus = 500
    await expect(getTenantSession()).rejects.toThrow()
  })
})
