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
