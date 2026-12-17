import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  createPublicOrder,
  getPublicCatalog,
  getPublicOrder,
  publicOrderingKeys,
  resolvePublicTable,
} from './public-ordering'
import { getPublicRecommendations, recommendationKeys } from './recommendation'
import {
  createPublicOrderReview,
  exportLabeledReviews,
  listReviews,
  retryReviewSentiment,
  setReviewManualSentiment,
} from './reviews'
import { installApiAdapter } from '#/test/api-adapter'

let api: ReturnType<typeof installApiAdapter>

beforeEach(() => {
  api = installApiAdapter()
})
afterEach(() => api.restore())

describe('public order API boundary', () => {
  it('uses encoded table and order tokens without a client tenant ID', async () => {
    api.respondWith({ id: 'table-1' })
    await resolvePublicTable('tenant/table?')
    await getPublicCatalog('tenant/table?')
    await getPublicOrder('order/one?')

    expect(api.calls.map((call) => call.url)).toEqual([
      '/api/v1/public/tables/tenant%2Ftable%3F',
      '/api/v1/public/tables/tenant%2Ftable%3F/catalog',
      '/api/v1/public/orders/order%2Fone%3F',
    ])
    expect(api.calls.every((call) => call.baseURL === '')).toBe(true)
    expect(publicOrderingKeys.table('table-a')).not.toEqual(
      publicOrderingKeys.table('table-b'),
    )
  })

  it('sends the checkout retry key and propagates a rejected order', async () => {
    const input = {
      customerPhone: '081234567890',
      paymentMethod: 'cash' as const,
      items: [{ menuItemId: 'tea', quantity: 1, optionChoiceIds: [] }],
    }
    api.respondWith({ id: 'order-1' })
    expect(await createPublicOrder('table/one', input, 'retry-1')).toEqual({
      id: 'order-1',
    })
    expect(api.calls[0]?.url).toBe('/api/v1/public/tables/table%2Fone/orders')
    expect(api.calls[0]?.headers.get('Idempotency-Key')).toBe('retry-1')
    expect(JSON.parse(String(api.calls[0]?.data))).toEqual(input)

    api.rejectWith(409, { error: { code: 'TABLE_PENDING_ORDER_LIMIT' } })
    await expect(
      createPublicOrder('table/one', input, 'retry-2'),
    ).rejects.toMatchObject({ response: { status: 409 } })
    expect(api.calls).toHaveLength(2)
  })

  it('scopes recommendations to the table and deduplicates the cart query', async () => {
    api.respondWith({ items: [] })
    await getPublicRecommendations('table/one', {
      surface: 'keranjang',
      cart: ['tea', 'tea', 'rice'],
      anchor: 'tea',
    })

    expect(api.calls[0]?.url).toBe(
      '/api/v1/public/tables/table%2Fone/recommendations',
    )
    expect(api.calls[0]?.params).toEqual({
      surface: 'keranjang',
      cart: 'tea,rice',
      anchor: 'tea',
    })
    expect(
      recommendationKeys.publicList('table-a', {
        surface: 'menu',
        cart: [],
      }),
    ).not.toEqual(
      recommendationKeys.publicList('table-b', {
        surface: 'menu',
        cart: [],
      }),
    )
  })
})

describe('customer and admin review API boundary', () => {
  it('submits review payload to the order token and preserves duplicate failure', async () => {
    const input = {
      rating: 5,
      tags: ['tasty' as const],
      comment: 'Enak',
    }
    api.respondWith({ id: 'review-1', tags: ['tasty'] })
    expect(await createPublicOrderReview('order/one', input)).toMatchObject({
      id: 'review-1',
      tags: ['tasty'],
    })
    expect(api.calls[0]?.url).toBe('/api/v1/public/orders/order%2Fone/review')
    expect(JSON.parse(String(api.calls[0]?.data))).toEqual(input)

    api.rejectWith(409, { error: { code: 'REVIEW_ALREADY_EXISTS' } })
    await expect(
      createPublicOrderReview('order/one', input),
    ).rejects.toMatchObject({ response: { status: 409 } })
  })

  it('sends explicit sentiment filters and mutation, then exports rows', async () => {
    api.respondWith([])
    await listReviews({ sentiment: 'negative', needsReview: false, page: 2 })
    expect(api.calls[0]?.params).toEqual({
      sentiment: 'negative',
      needsReview: 'false',
      page: 2,
    })

    api.respondWith({ id: 'review-1', tags: [] })
    await setReviewManualSentiment('review/one', 'neutral')
    expect(api.calls[1]?.url).toBe('/api/v1/reviews/review%2Fone/sentiment')
    expect(JSON.parse(String(api.calls[1]?.data))).toEqual({
      sentiment: 'neutral',
    })

    api.respondWith([{ reviewId: 'review-1' }])
    expect(await exportLabeledReviews()).toEqual([{ reviewId: 'review-1' }])
    expect(api.calls[2]?.url).toBe('/api/v1/reviews/export')
  })

  it('propagates 404/409 for invalid or unpaid direct review links and 403 for Owner mutations', async () => {
    api.rejectWith(404, { error: { code: 'ORDER_NOT_FOUND' } })
    await expect(getPublicOrder('invalid-token')).rejects.toMatchObject({
      response: { status: 404 },
    })

    api.respondWith({ id: 'ord-unpaid', paymentStatus: 'pending_payment' })
    expect(await getPublicOrder('unpaid-token')).toMatchObject({
      paymentStatus: 'pending_payment',
    })

    api.rejectWith(409, { error: { code: 'ORDER_NOT_PAID' } })
    await expect(
      createPublicOrderReview('unpaid-token', { rating: 5, tags: [] }),
    ).rejects.toMatchObject({ response: { status: 409 } })

    api.rejectWith(403, { error: { code: 'FORBIDDEN_ROLE' } })
    await expect(
      setReviewManualSentiment('review-1', 'neutral'),
    ).rejects.toMatchObject({ response: { status: 403 } })

    api.rejectWith(403, { error: { code: 'FORBIDDEN_ROLE' } })
    await expect(retryReviewSentiment('review-1')).rejects.toMatchObject({
      response: { status: 403 },
    })
  })
})
