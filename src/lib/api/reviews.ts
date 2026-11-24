import { apiClient } from './client'

interface ApiEnvelope<T> {
  data: T
}

interface PaginatedEnvelope<T> {
  data: T[]
  meta: {
    page: number
    limit: number
    total: number
  }
}

export type ReviewSentimentLabel = 'positive' | 'neutral' | 'negative'
export type ReviewAiStatus = 'pending' | 'completed' | 'skipped' | 'failed'
export type ReviewTag =
  | 'slow_service'
  | 'tasty'
  | 'friendly_staff'
  | 'cold_food'
  | 'good_value'
  | 'cozy_place'

export interface PublicReview {
  id: string
  orderId: string
  rating: number
  tags: ReviewTag[]
  comment: string | null
  createdAt: string
}

export interface ReviewItem {
  id: string
  orderId: string
  invoiceNumber: string | null
  tableCode: string | null
  rating: number
  tags: ReviewTag[]
  comment: string | null
  effectiveSentiment: ReviewSentimentLabel | null
  aiSentiment: ReviewSentimentLabel | null
  aiProbPositive: number | null
  aiConfidence: number | null
  aiNeedsReview: boolean
  aiModelVersion: string | null
  aiStatus: ReviewAiStatus
  aiScoredAt: string | null
  aiError: string | null
  manualSentiment: ReviewSentimentLabel | null
  manualLabeledBy: string | null
  manualLabeledAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ReviewSummary {
  totalReviews: number
  thisWeekReviews: number
  averageRating: number | null
  positiveCount: number
  neutralCount: number
  negativeCount: number
  unscoredCount: number
  needsReviewCount: number
  manualLabeledCount: number
}

export interface ReviewExportRow {
  reviewId: string
  rating: number
  comment: string | null
  manualSentiment: ReviewSentimentLabel
  aiSentiment: ReviewSentimentLabel | null
  aiProbPositive: number | null
  aiModelVersion: string | null
  manualLabeledAt: string
}

export interface CreatePublicReviewInput {
  rating: number
  tags: ReviewTag[]
  comment?: string
}

export interface ListReviewsParams {
  page?: number
  pageSize?: number
  sentiment?: ReviewSentimentLabel
  needsReview?: boolean
  aiStatus?: ReviewAiStatus
  rating?: number
}

export const reviewKeys = {
  all: ['reviews'] as const,
  publicOrder: (orderToken: string) =>
    ['reviews', 'public-order', orderToken] as const,
  list: (params: ListReviewsParams) => ['reviews', 'list', params] as const,
  summary: () => ['reviews', 'summary'] as const,
}

export async function getPublicOrderReview(orderToken: string) {
  const response = await apiClient.get<ApiEnvelope<PublicReview | null>>(
    `/api/v1/public/orders/${encodeURIComponent(orderToken)}/review`,
  )
  return response.data.data
}

export async function createPublicOrderReview(
  orderToken: string,
  input: CreatePublicReviewInput,
) {
  const response = await apiClient.post<ApiEnvelope<PublicReview>>(
    `/api/v1/public/orders/${encodeURIComponent(orderToken)}/review`,
    input,
  )
  return response.data.data
}

export async function listReviews(params: ListReviewsParams = {}) {
  const query: Record<string, string | number> = {}
  if (params.page !== undefined) query.page = params.page
  if (params.pageSize !== undefined) query.pageSize = params.pageSize
  if (params.sentiment) query.sentiment = params.sentiment
  if (params.needsReview !== undefined) {
    query.needsReview = String(params.needsReview)
  }
  if (params.aiStatus) query.aiStatus = params.aiStatus
  if (params.rating !== undefined) query.rating = params.rating

  const response = await apiClient.get<PaginatedEnvelope<ReviewItem>>(
    '/api/v1/reviews',
    { params: query },
  )
  return response.data
}

export async function getReviewsSummary() {
  const response = await apiClient.get<ApiEnvelope<ReviewSummary>>(
    '/api/v1/reviews/summary',
  )
  return response.data.data
}

export async function setReviewManualSentiment(
  reviewId: string,
  sentiment: ReviewSentimentLabel | null,
) {
  const response = await apiClient.patch<ApiEnvelope<ReviewItem>>(
    `/api/v1/reviews/${encodeURIComponent(reviewId)}/sentiment`,
    { sentiment },
  )
  return response.data.data
}

export async function retryReviewSentiment(reviewId: string) {
  const response = await apiClient.post<ApiEnvelope<ReviewItem>>(
    `/api/v1/reviews/${encodeURIComponent(reviewId)}/retry-sentiment`,
  )
  return response.data.data
}

export async function exportLabeledReviews() {
  const response = await apiClient.get<ApiEnvelope<ReviewExportRow[]>>(
    '/api/v1/reviews/export',
  )
  return response.data.data
}
