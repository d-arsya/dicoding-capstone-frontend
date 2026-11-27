import { describe, expect, it } from 'vitest'
import { normalizePublicReview } from './reviews'
import type { PublicReview } from './reviews'

const review: PublicReview = {
  id: 'review-1',
  orderId: 'order-1',
  rating: 5,
  tags: ['tasty'],
  comment: null,
  createdAt: '2026-11-27T00:00:00.000Z',
}

describe('normalizePublicReview', () => {
  it('keeps supported tags', () => {
    expect(normalizePublicReview(review).tags).toEqual(['tasty'])
  })

  it('uses an empty array for a legacy response without tags', () => {
    const legacy = { ...review, tags: undefined } as unknown as PublicReview
    expect(normalizePublicReview(legacy).tags).toEqual([])
  })
})
