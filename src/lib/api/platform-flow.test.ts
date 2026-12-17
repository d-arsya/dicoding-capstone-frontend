import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  getPlatformAssistantTenant,
  getPlatformAssistantUsage,
  getPlatformSession,
  listPlatformTenants,
  loginPlatform,
  platformAssistantKeys,
  platformTenantKeys,
} from './platform'
import {
  getPlatformSentimentOverview,
  getPlatformSentimentTenant,
  platformSentimentKeys,
  reloadPlatformSentimentModel,
} from './platform-sentiment'
import { installApiAdapter } from '#/test/api-adapter'

let api: ReturnType<typeof installApiAdapter>

beforeEach(() => {
  api = installApiAdapter()
})
afterEach(() => api.restore())

const businessCalls = () =>
  api.calls.filter((call) => call.url !== '/api/v1/auth/csrf')

describe('platform API boundary', () => {
  it('uses the separate platform session and sends login with CSRF', async () => {
    api.respondWith({ operator: { email: 'operator@example.test' } })
    expect(await getPlatformSession()).toEqual({
      email: 'operator@example.test',
    })
    expect(await loginPlatform('operator@example.test', 'password123')).toEqual(
      {
        email: 'operator@example.test',
      },
    )
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/platform/me',
      '/api/v1/platform/login',
    ])
    expect(businessCalls()[1]?.headers.get('X-CSRF-Token')).toBe('csrf-test')
    expect(JSON.parse(String(businessCalls()[1]?.data))).toEqual({
      email: 'operator@example.test',
      password: 'password123',
    })
  })

  it('keeps tenant search, status, and pagination in the platform request', async () => {
    api.respondWith([])
    expect(
      await listPlatformTenants({
        page: 2,
        limit: 10,
        search: 'Banyu',
        status: 'active',
        sort: 'name',
      }),
    ).toEqual({ items: [], meta: { page: 2, limit: 10, total: 0 } })
    expect(businessCalls()[0]?.url).toBe('/api/v1/platform/tenants')
    expect(businessCalls()[0]?.params).toEqual({
      page: 2,
      limit: 10,
      search: 'Banyu',
      status: 'active',
      sort: 'name',
    })
    expect(
      platformTenantKeys.list({ page: 1, limit: 10, sort: 'name' }),
    ).not.toEqual(
      platformTenantKeys.list({ page: 1, limit: 10, sort: 'newest' }),
    )
  })

  it('scopes assistant usage detail to a tenant and date range', async () => {
    api.respondWith({ totalMessages: 1 })
    await getPlatformAssistantUsage({ from: '2026-12-01', to: '2026-12-17' })
    await getPlatformAssistantTenant('tenant/one', {
      from: '2026-12-01',
      to: '2026-12-17',
    })
    expect(businessCalls().map((call) => call.url)).toEqual([
      '/api/v1/platform/assistant-usage',
      '/api/v1/platform/assistant-usage/tenant%2Fone',
    ])
    expect(businessCalls()[1]?.params).toEqual({
      from: '2026-12-01',
      to: '2026-12-17',
    })
    expect(platformAssistantKeys.tenant('tenant-a', {})).not.toEqual(
      platformAssistantKeys.tenant('tenant-b', {}),
    )
  })

  it('sends sentiment period and tenant drill-down requests', async () => {
    api.respondWith({ totals: { totalReviews: 2 }, tenants: [] })
    for (const days of [7, 30, 90, 365]) {
      await getPlatformSentimentOverview(days)
    }
    await getPlatformSentimentTenant('tenant/one', 30)
    expect(
      businessCalls()
        .slice(0, 4)
        .map((call) => call.params),
    ).toEqual([{ days: 7 }, { days: 30 }, { days: 90 }, { days: 365 }])
    expect(businessCalls()[4]?.url).toBe(
      '/api/v1/platform/sentiment/tenant%2Fone',
    )
    expect(platformSentimentKeys.tenant('tenant-a', 30)).not.toEqual(
      platformSentimentKeys.tenant('tenant-b', 30),
    )
  })

  it('requests model reload and surfaces a failed response', async () => {
    api.respondWith({ status: 'reloaded', modelVersion: 'v2', source: 's3' })
    expect(await reloadPlatformSentimentModel()).toMatchObject({
      status: 'reloaded',
    })
    expect(businessCalls()[0]?.url).toBe('/api/v1/platform/sentiment/reload')
    expect(businessCalls()[0]?.method).toBe('post')

    api.rejectWith(503, { error: { code: 'MODEL_UNAVAILABLE' } })
    await expect(reloadPlatformSentimentModel()).rejects.toMatchObject({
      response: { status: 503 },
    })
  })
})
