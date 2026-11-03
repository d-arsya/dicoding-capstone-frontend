import axios from 'axios'

export const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:4050' : '')

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10_000,
})
