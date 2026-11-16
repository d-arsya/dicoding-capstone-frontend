import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatbotError, createChatSession } from '#/lib/api/chatbot'
import type { ChatSession } from '#/lib/api/chatbot'

const STORAGE_PREFIX = 'tumbass:chat:v1:'
const RENEW_MARGIN_MS = 60_000
// Penerbitan gagal karena alasan ini berarti chatbot memang tidak bisa dipakai di meja ini.
const UNAVAILABLE_CODES = new Set([
  'CHATBOT_DISABLED',
  'CHATBOT_NOT_CONFIGURED',
  'TABLE_NOT_FOUND',
])

export type ChatAvailability = 'checking' | 'ready' | 'unavailable'
export type ChatSessionHandle = ReturnType<typeof useChatSession>

/**
 * Token sesi chat per meja (kontrak-chatbot.md 2 dan 6). Token disimpan di
 * sessionStorage dengan kunci per `tableToken`, diperpanjang memakai
 * `previousToken` agar riwayat percakapan tetap tersambung.
 */
export function useChatSession(tableToken: string) {
  const [stored] = useState(() => loadSession(tableToken))
  const sessionRef = useRef<ChatSession | null>(stored)
  const pendingRef = useRef<Promise<ChatSession> | null>(null)
  const [availability, setAvailability] = useState<ChatAvailability>('checking')

  const issue = useCallback(
    async (previousToken?: string) => {
      try {
        return await createChatSession(tableToken, previousToken)
      } catch (error) {
        // Token lama di luar masa tenggang perpanjangan: mulai sesi baru.
        if (
          previousToken &&
          error instanceof ChatbotError &&
          error.status === 401
        ) {
          return createChatSession(tableToken)
        }
        throw error
      }
    },
    [tableToken],
  )

  const getSession = useCallback(
    (options: { renew?: boolean } = {}) => {
      const current = sessionRef.current
      if (
        !options.renew &&
        current &&
        Date.parse(current.expiresAt) - Date.now() > RENEW_MARGIN_MS
      ) {
        return Promise.resolve(current)
      }
      pendingRef.current ??= issue(current?.token)
        .then((session) => {
          sessionRef.current = session
          saveSession(tableToken, session)
          setAvailability('ready')
          return session
        })
        .catch((error: unknown) => {
          if (
            error instanceof ChatbotError &&
            UNAVAILABLE_CODES.has(error.code)
          ) {
            sessionRef.current = null
            clearSession(tableToken)
            setAvailability('unavailable')
          }
          throw error
        })
        .finally(() => {
          pendingRef.current = null
        })
      return pendingRef.current
    },
    [issue, tableToken],
  )

  const resetSession = useCallback(() => {
    sessionRef.current = null
    clearSession(tableToken)
  }, [tableToken])

  const markUnavailable = useCallback(() => setAvailability('unavailable'), [])

  useEffect(() => {
    // Tombol chat hanya tampil bila token bisa diterbitkan.
    getSession().then(
      () => setAvailability('ready'),
      () => setAvailability('unavailable'),
    )
  }, [getSession])

  return {
    availability,
    // Sesi dari kunjungan sebelumnya (tab yang sama) punya riwayat untuk dimuat.
    hadSession: stored !== null,
    getSession,
    resetSession,
    markUnavailable,
  }
}

function loadSession(tableToken: string): ChatSession | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_PREFIX + tableToken)
    if (!stored) return null
    const session = JSON.parse(stored) as Partial<ChatSession>
    const valid =
      typeof session.token === 'string' &&
      typeof session.sessionId === 'string' &&
      typeof session.expiresAt === 'string' &&
      typeof session.chatbotUrl === 'string'
    return valid ? (session as ChatSession) : null
  } catch {
    return null
  }
}

function saveSession(tableToken: string, session: ChatSession) {
  try {
    sessionStorage.setItem(STORAGE_PREFIX + tableToken, JSON.stringify(session))
  } catch {
    // Penyimpanan diblokir (mode privat): sesi tetap hidup di memori halaman.
  }
}

function clearSession(tableToken: string) {
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + tableToken)
  } catch {
    // Abaikan; tidak ada yang perlu dibersihkan.
  }
}
