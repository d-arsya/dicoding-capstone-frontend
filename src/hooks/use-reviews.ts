import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPublicOrderReview,
  exportLabeledReviews,
  getPublicOrderReview,
  getReviewsSummary,
  listReviews,
  retryReviewSentiment,
  reviewKeys,
  setReviewManualSentiment,
} from '#/lib/api/reviews'
import type {
  CreatePublicReviewInput,
  ListReviewsParams,
  ReviewSentimentLabel,
} from '#/lib/api/reviews'

export function usePublicOrderReview(orderToken: string, enabled = true) {
  return useQuery({
    queryKey: reviewKeys.publicOrder(orderToken),
    queryFn: () => getPublicOrderReview(orderToken),
    enabled: Boolean(orderToken) && enabled,
    retry: false,
  })
}

export function useCreatePublicReview(orderToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePublicReviewInput) =>
      createPublicOrderReview(orderToken, input),
    onSuccess: (created) => {
      queryClient.setQueryData(reviewKeys.publicOrder(orderToken), created)
    },
  })
}

export function useReviews(params: ListReviewsParams) {
  return useQuery({
    queryKey: reviewKeys.list(params),
    queryFn: () => listReviews(params),
  })
}

export function useReviewsSummary() {
  return useQuery({
    queryKey: reviewKeys.summary(),
    queryFn: getReviewsSummary,
  })
}

export function useSetManualSentiment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      reviewId: string
      sentiment: ReviewSentimentLabel | null
    }) => setReviewManualSentiment(input.reviewId, input.sentiment),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.all })
    },
  })
}

export function useRetryReviewSentiment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (reviewId: string) => retryReviewSentiment(reviewId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.all })
    },
  })
}

export function useExportLabeledReviews() {
  return useMutation({
    mutationFn: exportLabeledReviews,
  })
}
