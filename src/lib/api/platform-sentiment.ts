import { apiClient } from './client'

interface ApiEnvelope<T> {
  data: T
}

export interface PlatformSentimentModelHealth {
  configured: boolean
  ready: boolean
  modelVersion: string | null
}

export interface PlatformSentimentTotals {
  totalReviews: number
  thisWeekReviews: number
  averageRating: number | null
  positiveCount: number
  neutralCount: number
  negativeCount: number
  unscoredCount: number
  needsReviewCount: number
  failedCount: number
  manualLabeledCount: number
  overrideCount: number
  overrideRate: number | null
}

export interface PlatformSentimentVersion {
  modelVersion: string
  totalScored: number
  manualLabeledCount: number
  overrideCount: number
  overrideRate: number | null
}

export interface PlatformSentimentTenantRow {
  tenantId: string
  tenantName: string
  slug: string
  totalReviews: number
  averageRating: number | null
  positiveCount: number
  neutralCount: number
  negativeCount: number
  needsReviewCount: number
  failedCount: number
  manualLabeledCount: number
  overrideCount: number
  overrideRate: number | null
}

export interface PlatformSentimentOverview {
  days: number
  modelHealth: PlatformSentimentModelHealth
  totals: PlatformSentimentTotals
  byModelVersion: PlatformSentimentVersion[]
  tenants: PlatformSentimentTenantRow[]
}

export interface PlatformSentimentTenantDetail {
  days: number
  tenantId: string
  tenantName: string
  slug: string
  totals: PlatformSentimentTotals
  ratingDistribution: Array<{ rating: number; count: number }>
  byModelVersion: PlatformSentimentVersion[]
}

export interface PlatformSentimentReloadResult {
  status: 'reloaded'
  modelVersion: string
  source: string
}

export const platformSentimentKeys = {
  all: ['platform-sentiment'] as const,
  overview: (days: number) => ['platform-sentiment', 'overview', days] as const,
  tenant: (tenantId: string, days: number) =>
    ['platform-sentiment', 'tenant', tenantId, days] as const,
}

export async function getPlatformSentimentOverview(days = 30) {
  const response = await apiClient.get<ApiEnvelope<PlatformSentimentOverview>>(
    '/api/v1/platform/sentiment',
    { params: { days } },
  )
  return response.data.data
}

export async function getPlatformSentimentTenant(tenantId: string, days = 30) {
  const response = await apiClient.get<
    ApiEnvelope<PlatformSentimentTenantDetail>
  >(`/api/v1/platform/sentiment/${encodeURIComponent(tenantId)}`, {
    params: { days },
  })
  return response.data.data
}

export async function reloadPlatformSentimentModel() {
  const response = await apiClient.post<
    ApiEnvelope<PlatformSentimentReloadResult>
  >('/api/v1/platform/sentiment/reload')
  return response.data.data
}
