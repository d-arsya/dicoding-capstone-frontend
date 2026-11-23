import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ChatbotError,
  chatbotKeys,
  createChatSession,
  getChatHistory,
  streamChatMessage,
} from '#/lib/api/chatbot'
import type {
  ChatEvent,
  ChatMessageInput,
  ChatSession,
} from '#/lib/api/chatbot'

const STORAGE_PREFIX = 'tumbass:chat:v1:'
// Id sesi yang sudah dipakai mengirim pesan; hanya sesi ini yang diatribusikan ke pesanan.
const USED_PREFIX = 'tumbass:chat:v1:used:'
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
    tableToken,
    availability,
    // Sesi dari kunjungan sebelumnya (tab yang sama) punya riwayat untuk dimuat.
    hadSession: stored !== null,
    getSession,
    resetSession,
    markUnavailable,
  }
}

/** Riwayat percakapan sesi lama; dimuat sekali saat panel pertama dibuka. */
export function useChatHistory(chat: ChatSessionHandle, enabled: boolean) {
  return useQuery({
    queryKey: chatbotKeys.history(chat.tableToken),
    queryFn: async () =>
      getChatHistory(chat.tableToken, await chat.getSession()),
    enabled: enabled && chat.hadSession && chat.availability === 'ready',
    // Riwayat hanya pelengkap: tanpa coba ulang dan tidak dimuat ulang diam-diam.
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
  })
}

/** Bagian sesi yang dibutuhkan pengiriman pesan; memudahkan uji tanpa React. */
export type ChatSessionControls = Pick<
  ChatSessionHandle,
  'tableToken' | 'getSession' | 'resetSession' | 'markUnavailable'
>

/**
 * Kirim satu pesan dan alirkan event balasannya. Urusan sesi ditangani di sini:
 * token kedaluwarsa diperpanjang lalu pesan dikirim ulang dengan `clientMessageId`
 * yang sama (idempoten di layanan chatbot), token tidak sah membuang sesi, dan
 * chatbot nonaktif menyembunyikan widget. Galat selalu berupa `ChatbotError`.
 */
export async function sendWithSession(
  chat: ChatSessionControls,
  input: ChatMessageInput,
  onEvent: (event: ChatEvent) => void,
  stream: typeof streamChatMessage = streamChatMessage,
  allowRenew = true,
): Promise<void> {
  try {
    const session = await chat.getSession()
    await stream(chat.tableToken, session, input, onEvent)
    markSessionUsed(chat.tableToken, session.sessionId)
  } catch (error) {
    const failure =
      error instanceof ChatbotError
        ? error
        : new ChatbotError('NETWORK_ERROR', 'Asisten belum dapat dihubungi.', 0)
    if (allowRenew && failure.code === 'TOKEN_EXPIRED') {
      await chat.getSession({ renew: true }).catch(() => undefined)
      return sendWithSession(chat, input, onEvent, stream, false)
    }
    if (failure.code === 'TOKEN_INVALID') chat.resetSession()
    if (failure.code === 'CHATBOT_DISABLED') chat.markUnavailable()
    throw failure
  }
}

export function useSendChatMessage(chat: ChatSessionHandle) {
  return useCallback(
    (input: ChatMessageInput, onEvent: (event: ChatEvent) => void) =>
      sendWithSession(chat, input, onEvent),
    [chat],
  )
}

/**
 * Token sesi chat untuk atribusi pesanan (kontrak-chatbot.md 3.5), hanya bila
 * pelanggan sudah mengirim minimal satu pesan di sesi itu. Nest memverifikasi
 * token dan mengabaikannya bila tidak sah, jadi pesanan tidak pernah gagal karenanya.
 */
export function chatSessionTokenForOrder(tableToken: string) {
  const session = loadSession(tableToken)
  if (!session) return undefined
  try {
    const used = sessionStorage.getItem(USED_PREFIX + tableToken)
    return used === session.sessionId ? session.token : undefined
  } catch {
    return undefined
  }
}

function markSessionUsed(tableToken: string, sessionId: string) {
  try {
    sessionStorage.setItem(USED_PREFIX + tableToken, sessionId)
  } catch {
    // Penyimpanan diblokir: pesanan hanya tidak diatribusikan ke chat.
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
      typeof session.expiresAt === 'string'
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
