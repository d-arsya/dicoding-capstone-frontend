import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPublicOrder,
  getPublicCatalog,
  getPublicOrder,
  getRealtimeCredentials,
  publicOrderingKeys,
  resolvePublicTable,
  submitPaymentProof,
} from '#/lib/api/public-ordering'
import type {
  CreateOrderInput,
  PublicCatalog,
  PublicOrder,
} from '#/lib/api/public-ordering'
import { useRealtimeInvalidation } from '#/lib/realtime/use-realtime-invalidation'
import {
  checkoutAttempt,
  clearCheckoutAttempt,
  clearPendingProof,
  forgetOrder,
  loadPendingProof,
  loadStoredOrderTokens,
  rememberOrder,
  savePendingProof,
} from '#/features/customer-ordering/cart'
import { chatSessionTokenForOrder } from './use-chatbot'

const finalStatuses = new Set<PublicOrder['status']>(['delivered', 'expired'])

/** True while the order can still change (not delivered or expired). */
export function isOrderActive(order: PublicOrder | undefined) {
  return Boolean(order && !finalStatuses.has(order.status))
}

export function usePublicTable(tableToken: string) {
  return useQuery({
    queryKey: publicOrderingKeys.table(tableToken),
    queryFn: () => resolvePublicTable(tableToken),
    retry: 1,
  })
}

export function usePublicCatalog(tableToken: string) {
  return useQuery({
    queryKey: publicOrderingKeys.catalog(tableToken),
    queryFn: () => getPublicCatalog(tableToken),
    retry: 1,
  })
}

/** Polls every 10 seconds only while `polling` and the order is not final. */
export function usePublicOrder(orderToken: string, polling: boolean) {
  return useQuery({
    queryKey: publicOrderingKeys.order(orderToken),
    queryFn: () => getPublicOrder(orderToken),
    retry: 1,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      polling && isOrderActive(query.state.data) ? 10_000 : false,
  })
}

/** `onLiveChange(false)` while connecting or offline, so callers keep polling. */
export function usePublicOrderRealtime(
  orderToken: string,
  enabled: boolean,
  onLiveChange: (live: boolean) => void,
) {
  useRealtimeInvalidation({
    connectionKey: orderToken,
    enabled,
    getCredentials: () => getRealtimeCredentials(orderToken),
    queryKeys: [publicOrderingKeys.order(orderToken)],
    onLiveChange,
  })
}

/** Today's orders placed from this device; unreadable tokens are forgotten. */
export function useTodayOrders(catalog: PublicCatalog | undefined) {
  const [orders, setOrders] = useState<PublicOrder[]>([])

  useEffect(() => {
    if (!catalog) return
    let disposed = false
    const restaurantId = catalog.restaurantId
    const timezone = catalog.timezone
    const tokens = loadStoredOrderTokens(restaurantId)
    if (tokens.length === 0) {
      setOrders([])
      return
    }
    void Promise.all(
      tokens.map(async (token) => {
        try {
          return await getPublicOrder(token)
        } catch {
          forgetOrder(restaurantId, token)
          return null
        }
      }),
    ).then((results) => {
      if (disposed) return
      setOrders(
        results
          .filter(
            (order): order is PublicOrder =>
              order !== null && sameRestaurantDay(order.createdAt, timezone),
          )
          .sort(
            (left, right) =>
              new Date(right.createdAt).getTime() -
              new Date(left.createdAt).getTime(),
          ),
      )
    })
    return () => {
      disposed = true
    }
  }, [catalog])

  return orders
}

function sameRestaurantDay(createdAt: string, timezone: string) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const today = formatter.format(new Date())
  return formatter.format(new Date(createdAt)) === today
}

/**
 * Reuses the idempotency key while the same cart is retried; on success the
 * key is dropped and the order is remembered on this device.
 */
/**
 * Body dan kunci idempotensi pesanan. Kunci dihitung dari isi pesanan saja:
 * token chat bisa diperpanjang di antara dua percobaan kirim, dan pesanan yang
 * sama tidak boleh tercipta dua kali.
 */
export function orderRequest(tableToken: string, input: CreateOrderInput) {
  const idempotencyKey = checkoutAttempt(tableToken, input)
  const chatSessionToken = chatSessionTokenForOrder(tableToken)
  return {
    idempotencyKey,
    body: chatSessionToken ? { ...input, chatSessionToken } : input,
  }
}

export function useCreatePublicOrder(
  tableToken: string,
  restaurantId: string | undefined,
) {
  return useMutation({
    mutationFn: (input: CreateOrderInput) => {
      const request = orderRequest(tableToken, input)
      return createPublicOrder(tableToken, request.body, request.idempotencyKey)
    },
    onSuccess: (order) => {
      clearCheckoutAttempt(tableToken)
      if (restaurantId) rememberOrder(restaurantId, order.trackingToken)
    },
  })
}

/** A stored upload of the same file is reused, so a retry only re-confirms. */
export function useSubmitPaymentProof(orderToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const pending = loadPendingProof(orderToken, file)
      return submitPaymentProof(orderToken, file, pending, (attempt) =>
        savePendingProof(orderToken, file, attempt),
      )
    },
    onSuccess: () => {
      clearPendingProof(orderToken)
      void queryClient.invalidateQueries({
        queryKey: publicOrderingKeys.order(orderToken),
      })
    },
  })
}
