import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './client'
import { getPublicOrderReview } from './reviews'

describe('getPublicOrderReview', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns null when backend responds with { review: null }', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: { data: { review: null } },
    })

    const result = await getPublicOrderReview('order-token-1')
    expect(result).toBeNull()
  })

  it('returns null defensively when backend responds with empty object {}', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: { data: {} },
    })

    const result = await getPublicOrderReview('order-token-legacy')
    expect(result).toBeNull()
  })

  it('normalizes and returns the review when backend responds with { review: PublicReview }', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        data: {
          review: {
            id: 'rev-123',
            orderId: 'ord-123',
            rating: 5,
            tags: ['tasty', 'unknown_tag'],
            comment: 'Enak sekali',
            createdAt: '2026-12-04T10:00:00.000Z',
          },
        },
      },
    })

    const result = await getPublicOrderReview('order-token-2')
    expect(result).toEqual({
      id: 'rev-123',
      orderId: 'ord-123',
      rating: 5,
      tags: ['tasty'],
      comment: 'Enak sekali',
      createdAt: '2026-12-04T10:00:00.000Z',
    })
  })
})
