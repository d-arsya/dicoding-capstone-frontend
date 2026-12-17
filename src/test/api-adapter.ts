import { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { apiClient, clearApiSessionState } from '#/lib/api/client'

export function installApiAdapter() {
  const calls: InternalAxiosRequestConfig[] = []
  const previous = apiClient.defaults.adapter
  let payload: unknown = {}
  let status = 200

  const adapter: AxiosAdapter = (config) => {
    calls.push(config)
    const csrf = config.url === '/api/v1/auth/csrf'
    const response = {
      config,
      status: csrf ? 200 : status,
      statusText: csrf ? 'OK' : String(status),
      headers: new AxiosHeaders(),
      data: csrf
        ? { success: true, data: { csrfToken: 'csrf-test' } }
        : status >= 400
          ? payload
          : { success: true, data: payload, meta: null, error: null },
    }
    return status >= 400 && !csrf
      ? Promise.reject(
          new AxiosError(
            'request failed',
            'ERR_BAD_RESPONSE',
            config,
            null,
            response,
          ),
        )
      : Promise.resolve(response)
  }

  clearApiSessionState()
  apiClient.defaults.adapter = adapter
  return {
    calls,
    respondWith(value: unknown) {
      payload = value
      status = 200
    },
    rejectWith(httpStatus: number, value: unknown = {}) {
      payload = value
      status = httpStatus
    },
    restore() {
      if (previous) apiClient.defaults.adapter = previous
      else delete apiClient.defaults.adapter
      clearApiSessionState()
    },
  }
}
