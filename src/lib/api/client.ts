import axios from 'axios'

export const apiBaseUrl = ''

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10_000,
  withCredentials: true,
})

let csrfToken: string | null = null

export async function apiMutation<T>(
  request: (csrf: string) => Promise<T>,
): Promise<T> {
  if (!csrfToken) {
    const response = await apiClient.get<{
      data: { csrfToken: string }
    }>('/api/v1/auth/csrf')
    csrfToken = response.data.data.csrfToken
  }
  try {
    return await request(csrfToken)
  } catch (error) {
    csrfToken = null
    throw error
  }
}

export function clearApiSessionState() {
  csrfToken = null
}
