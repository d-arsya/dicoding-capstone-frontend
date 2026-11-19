import { useQueryClient } from '@tanstack/react-query'
import type { QueryKey } from '@tanstack/react-query'
import { Centrifuge } from 'centrifuge'
import { useEffect, useRef } from 'react'

export interface RealtimeCredentials {
  url: string
  connectionToken: string
  subscriptions: Array<{ channel: string; token: string }>
}

interface RealtimeInvalidationOptions {
  /** Reconnects when this changes, e.g. the tenant ID or order token. */
  connectionKey: string
  enabled?: boolean
  getCredentials: () => Promise<RealtimeCredentials>
  queryKeys: readonly QueryKey[]
  /** `false` while connecting or offline; callers keep polling until `true`. */
  onLiveChange?: (live: boolean) => void
}

/**
 * Subscribes to the first channel granted by the credentials and invalidates
 * `queryKeys` on every publication. Polling stays the fallback when it fails.
 */
export function useRealtimeInvalidation({
  connectionKey,
  enabled = true,
  getCredentials,
  queryKeys,
  onLiveChange,
}: RealtimeInvalidationOptions) {
  const queryClient = useQueryClient()
  const latest = useRef({ getCredentials, queryKeys, onLiveChange })
  useEffect(() => {
    latest.current = { getCredentials, queryKeys, onLiveChange }
  })

  useEffect(() => {
    if (!enabled) return
    let disposed = false
    let client: Centrifuge | null = null
    const setLive = (live: boolean) => {
      if (!disposed) latest.current.onLiveChange?.(live)
    }

    async function connect() {
      try {
        const credentials = await latest.current.getCredentials()
        const subscription = credentials.subscriptions.at(0)
        if (!subscription || disposed) throw new Error('REALTIME_UNAVAILABLE')

        client = new Centrifuge(credentials.url, {
          token: credentials.connectionToken,
          getToken: async () =>
            (await latest.current.getCredentials()).connectionToken,
        })
        client.on('connected', () => setLive(true))
        client.on('connecting', () => setLive(false))
        client.on('disconnected', () => setLive(false))
        client.on('error', () => setLive(false))

        const channel = client.newSubscription(subscription.channel, {
          token: subscription.token,
          getToken: async () => {
            const fresh = await latest.current.getCredentials()
            return (
              fresh.subscriptions.find(
                (candidate) => candidate.channel === subscription.channel,
              )?.token ?? ''
            )
          },
        })
        channel.on('publication', () => {
          for (const queryKey of latest.current.queryKeys) {
            void queryClient.invalidateQueries({ queryKey })
          }
        })
        channel.on('subscribed', () => setLive(true))
        channel.on('subscribing', () => setLive(false))
        channel.on('unsubscribed', () => setLive(false))
        channel.on('error', () => setLive(false))
        channel.subscribe()
        client.connect()
      } catch {
        setLive(false)
      }
    }

    void connect()
    return () => {
      disposed = true
      client?.disconnect()
    }
  }, [connectionKey, enabled, queryClient])
}
