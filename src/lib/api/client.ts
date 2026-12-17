import axios from 'axios'

// Optional keys also accept `undefined`: axios params and JSON bodies drop undefined keys.
type Loose<T> = {
  [K in keyof T]: {} extends Pick<T, K> ? T[K] | undefined : T[K]
}

export type QueryOf<TOperation> = TOperation extends {
  parameters: { query?: infer Params }
}
  ? Loose<NonNullable<Params>>
  : never

export type BodyOf<TOperation> = TOperation extends {
  requestBody: { content: { 'application/json': infer Body } }
}
  ? Loose<Body>
  : never

export const apiBaseUrl = ''

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10_000,
  withCredentials: true,
})

let csrfToken: string | null = null

function isCsrfInvalidError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) {
    return false
  }
  const body = error.response.data as { error?: { code?: unknown } } | undefined
  return body?.error?.code === 'CSRF_INVALID'
}

export async function apiMutation<T>(
  request: (csrf: string) => Promise<T>,
): Promise<T> {
  const fetchToken = async () => {
    const response = await apiClient.get<{
      data: { csrfToken: string }
    }>('/api/v1/auth/csrf')
    csrfToken = response.data.data.csrfToken
    return csrfToken
  }

  const token = csrfToken ?? (await fetchToken())
  try {
    return await request(token)
  } catch (error) {
    csrfToken = null
    if (isCsrfInvalidError(error)) {
      return await request(await fetchToken())
    }
    throw error
  }
}

export function clearApiSessionState() {
  csrfToken = null
}
