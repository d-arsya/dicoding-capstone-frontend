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

export const recommendationKeys = {
  settings: (tenantId: string) =>
    ['tenant', tenantId, 'recommendation', 'settings'] as const,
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
