import { AxiosHeaders } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { apiClient, apiMutation, clearApiSessionState } from './client'

describe('apiMutation CSRF handling', () => {
  const previousAdapter = apiClient.defaults.adapter

  afterEach(() => {
    if (previousAdapter) apiClient.defaults.adapter = previousAdapter
    else delete apiClient.defaults.adapter
    clearApiSessionState()
  })

  it('refreshes CSRF token and retries once on 403 CSRF_INVALID', async () => {
    let csrfFetches = 0
    let mutationAttempts = 0
    const seenTokens: Array<string | undefined> = []

    clearApiSessionState()
    apiClient.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/auth/csrf') {
        csrfFetches += 1
        return {
          config,
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          data: { data: { csrfToken: `csrf-${csrfFetches}` } },
        }
      }
      mutationAttempts += 1
      seenTokens.push(String(config.headers['X-CSRF-Token']))
      if (mutationAttempts === 1) {
        const err = Object.assign(new Error('csrf rejected'), {
          isAxiosError: true,
          response: {
            status: 403,
            data: { error: { code: 'CSRF_INVALID' } },
          },
        })
        throw err
      }
      return {
        config,
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        data: { data: { ok: true } },
      }
    }

    const result = await apiMutation((csrf) =>
      apiClient.post(
        '/api/v1/orders/123/transition',
        {},
        { headers: { 'X-CSRF-Token': csrf } },
      ),
    )
    expect(result.data).toEqual({ data: { ok: true } })
    expect(csrfFetches).toBe(2)
    expect(mutationAttempts).toBe(2)
    expect(seenTokens).toEqual(['csrf-1', 'csrf-2'])
  })

  it('does not retry non-CSRF 403 errors', async () => {
    let csrfFetches = 0
    let mutationAttempts = 0

    clearApiSessionState()
    apiClient.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/auth/csrf') {
        csrfFetches += 1
        return {
          config,
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          data: { data: { csrfToken: 'csrf-1' } },
        }
      }
      mutationAttempts += 1
      const err = Object.assign(new Error('pin invalid'), {
        isAxiosError: true,
        response: {
          status: 403,
          data: { error: { code: 'PIN_INVALID' } },
        },
      })
      throw err
    }

    await expect(
      apiMutation((csrf) =>
        apiClient.post(
          '/api/v1/orders/123/void',
          {},
          { headers: { 'X-CSRF-Token': csrf } },
        ),
      ),
    ).rejects.toMatchObject({ response: { status: 403 } })
    expect(csrfFetches).toBe(1)
    expect(mutationAttempts).toBe(1)
  })
})
