import { describe, expect, it } from 'vitest'
import { resolveCustomerReviewScreen } from './customer-review-page'
import {
  canRelabelReviews,
  reviewMutationControls,
} from './reviews-dashboard-page'
import type { PublicReview } from '#/lib/api/reviews'

const existingReview: PublicReview = {
  id: 'rev-1',
  orderId: 'ord-1',
  rating: 5,
  tags: ['tasty'],
  comment: 'Enak',
  createdAt: '2026-12-17T10:00:00.000Z',
}

describe('customer review page guards', () => {
  it('shows not-found state for an invalid order token', () => {
    expect(
      resolveCustomerReviewScreen({
        orderPending: false,
        orderError: true,
        orderPaymentStatus: undefined,
        reviewPending: false,
        reviewError: false,
        justSubmitted: null,
        existingReview: undefined,
      }),
    ).toBe('not_found')
  })

  it('blocks review form and submission for an unpaid order', () => {
    for (const status of [
      'pending_payment',
      'pending_proof',
      'pending_verification',
      'rejected',
      'expired',
      'voided',
    ]) {
      expect(
        resolveCustomerReviewScreen({
          orderPending: false,
          orderError: false,
          orderPaymentStatus: status,
          reviewPending: false,
          reviewError: false,
          justSubmitted: null,
          existingReview: undefined,
        }),
      ).toBe('unpaid')
    }
  })

  it('renders the review form only for a paid order without an existing review', () => {
    expect(
      resolveCustomerReviewScreen({
        orderPending: false,
        orderError: false,
        orderPaymentStatus: 'paid',
        reviewPending: false,
        reviewError: false,
        justSubmitted: null,
        existingReview: null,
      }),
    ).toBe('form')

    expect(
      resolveCustomerReviewScreen({
        orderPending: false,
        orderError: false,
        orderPaymentStatus: 'paid',
        reviewPending: false,
        reviewError: false,
        justSubmitted: null,
        existingReview,
      }),
    ).toBe('already_reviewed')
  })
})

describe('owner vs admin review mutation controls', () => {
  it('keeps manual relabel and AI retry controls read-only for Owner and Cashier', () => {
    expect(canRelabelReviews('owner')).toBe(false)
    expect(canRelabelReviews('cashier')).toBe(false)
    expect(canRelabelReviews('admin')).toBe(true)

    expect(
      reviewMutationControls(canRelabelReviews('owner'), 'failed'),
    ).toEqual({
      showSaveButton: false,
      sentimentButtonsDisabled: true,
      showRetryAiButton: false,
    })

    expect(
      reviewMutationControls(canRelabelReviews('admin'), 'failed'),
    ).toEqual({
      showSaveButton: true,
      sentimentButtonsDisabled: false,
      showRetryAiButton: true,
    })
  })
})
