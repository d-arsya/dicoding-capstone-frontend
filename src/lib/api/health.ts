import type { paths } from './openapi.generated'
import { apiBaseUrl, apiClient } from './client'

export type HealthResponse =
  paths['/api/v1/health']['get']['responses'][200]['content']['application/json']
export type HealthData = HealthResponse['data']

export async function getHealth(signal?: AbortSignal): Promise<HealthData> {
  if (!apiBaseUrl) {
    throw new Error('VITE_API_BASE_URL belum dikonfigurasi untuk build ini.')
  }

  const response = await apiClient.get<HealthResponse>('/api/v1/health', {
    signal,
  })
  return response.data.data
}
