import { apiClient, apiMutation } from './client'
import type { BodyOf } from './client'
import type { components, operations } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
}

export type RecommendationSettings =
  components['schemas']['RecommendationSettingsResponseDto']
export type RecommendationRole =
  components['schemas']['RecommendationCategoryRoleDto']['role']
export type MenuRecommendationInput = BodyOf<
  operations['setRecommendationMenu']
>

export type RecommendationList =
  components['schemas']['RecommendationResponseDto']
export type RecommendedMenu = RecommendationList['items'][number]
export type RecommendationEvent = BodyOf<
  operations['recordRecommendationEvents']
>['events'][number]

export type PublicRecommendationParams = {
  surface: 'keranjang' | 'menu'
  cart: string[]
  anchor?: string | undefined
  session?: string | undefined
}

export const recommendationKeys = {
  settings: (tenantId: string) =>
    ['tenant', tenantId, 'recommendation', 'settings'] as const,
  // Tamu memakai token meja sebagai namespace (tanpa id tenant).
  publicList: (tableToken: string, params: PublicRecommendationParams) =>
    ['public-ordering', 'recommendations', tableToken, params] as const,
  cashier: (tenantId: string, cart: string[]) =>
    ['tenant', tenantId, 'recommendation', 'cashier', cart] as const,
}

export async function getCashierRecommendations(cart: string[]) {
  const response = await apiClient.get<ApiEnvelope<RecommendationList>>(
    '/api/v1/cashier/recommendations',
    { params: cart.length ? { cart: cart.join(',') } : {} },
  )
  return response.data.data
}

export async function getPublicRecommendations(
  tableToken: string,
  params: PublicRecommendationParams,
) {
  const query: Record<string, string> = { surface: params.surface }
  if (params.cart.length) query.cart = [...new Set(params.cart)].join(',')
  if (params.anchor) query.anchor = params.anchor
  if (params.session) query.session = params.session
  const response = await apiClient.get<ApiEnvelope<RecommendationList>>(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}/recommendations`,
    { params: query },
  )
  return response.data.data
}

export async function recordRecommendationEvents(
  tableToken: string,
  events: RecommendationEvent[],
) {
  await apiClient.post(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}/recommendations/events`,
    { events },
  )
}

export async function getRecommendationSettings() {
  const response = await apiClient.get<ApiEnvelope<RecommendationSettings>>(
    '/api/v1/recommendation-settings',
  )
  return response.data.data
}

async function save(method: 'patch' | 'put', url: string, body: object) {
  const response = await apiMutation((csrf) =>
    apiClient.request<ApiEnvelope<RecommendationSettings>>({
      method,
      url,
      data: body,
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
  return response.data.data
}

export const setCategoryRole = (categoryId: string, role: RecommendationRole) =>
  save('patch', `/api/v1/recommendation-settings/categories/${categoryId}`, {
    role,
  })

export const setMenuRecommendation = (
  menuItemId: string,
  input: MenuRecommendationInput,
) =>
  save('put', `/api/v1/recommendation-settings/menu-items/${menuItemId}`, input)
