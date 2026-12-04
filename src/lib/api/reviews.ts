import { apiClient } from './client'
import type { BodyOf, QueryOf } from './client'
import type { components, operations } from './openapi.generated'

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

export type PublicReview = components['schemas']['PublicReviewResponseDto']
export type ReviewItem = components['schemas']['ReviewItemResponseDto']
export type ReviewSummary = components['schemas']['ReviewSummaryResponseDto']
export type ReviewExportRow = components['schemas']['ReviewExportRowDto']
export type ReviewTag = PublicReview['tags'][number]
export type ReviewSentimentLabel = NonNullable<ReviewItem['effectiveSentiment']>
export type ReviewAiStatus = ReviewItem['aiStatus']
export type CreatePublicReviewInput = BodyOf<
  operations['createPublicOrderReview']
>
type GeneratedListReviewsParams = QueryOf<operations['listReviews']>
export type ListReviewsParams = Omit<
  GeneratedListReviewsParams,
  'needsReview'
> & { needsReview?: boolean | undefined }

export const reviewKeys = {
  all: ['reviews'] as const,
  publicOrder: (orderToken: string) =>
    ['reviews', 'public-order', orderToken] as const,
  list: (params: ListReviewsParams) => ['reviews', 'list', params] as const,
  summary: () => ['reviews', 'summary'] as const,
}

interface PublicOrderReviewLookup {
  review: PublicReview | null
}

export async function getPublicOrderReview(orderToken: string) {
  const response = await apiClient.get<
    ApiEnvelope<PublicOrderReviewLookup | PublicReview | null>
  >(`/api/v1/public/orders/${encodeURIComponent(orderToken)}/review`)
  const payload = response.data.data
  if (!payload) return null
  const review = 'review' in payload ? payload.review : payload
  return review && typeof review.id === 'string' && review.id.length > 0
    ? normalizePublicReview(review)
    : null
}

export async function createPublicOrderReview(
  orderToken: string,
  input: CreatePublicReviewInput,
) {
  const response = await apiClient.post<ApiEnvelope<PublicReview>>(
    `/api/v1/public/orders/${encodeURIComponent(orderToken)}/review`,
    input,
  )
  return normalizePublicReview(response.data.data)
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
  return {
    ...response.data,
    data: response.data.data.map(normalizeReviewItem),
  }
}

const reviewTags = new Set<ReviewTag>([
  'slow_service',
  'tasty',
  'friendly_staff',
  'cold_food',
  'good_value',
  'cozy_place',
])

export function normalizePublicReview(review: PublicReview): PublicReview {
  return { ...review, tags: normalizeTags(review) }
}

function normalizeReviewItem(review: ReviewItem): ReviewItem {
  return { ...review, tags: normalizeTags(review) }
}

function normalizeTags(review: { tags: ReviewTag[] }): ReviewTag[] {
  const tags: unknown = (review as { tags?: unknown }).tags
  return Array.isArray(tags)
    ? tags.filter(
        (tag): tag is ReviewTag =>
          typeof tag === 'string' && reviewTags.has(tag as ReviewTag),
      )
    : []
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
  return normalizeReviewItem(response.data.data)
}

export async function retryReviewSentiment(reviewId: string) {
  const response = await apiClient.post<ApiEnvelope<ReviewItem>>(
    `/api/v1/reviews/${encodeURIComponent(reviewId)}/retry-sentiment`,
  )
  return normalizeReviewItem(response.data.data)
}

export async function exportLabeledReviews() {
  const response = await apiClient.get<ApiEnvelope<ReviewExportRow[]>>(
    '/api/v1/reviews/export',
  )
  return response.data.data
}
