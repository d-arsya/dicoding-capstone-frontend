import axios from 'axios'
import { z } from 'zod'
import { apiClient } from './client'

export type ChatSession = {
  token: string
  sessionId: string
  expiresAt: string
  chatbotUrl?: string
}

/**
 * Event SSE layanan chatbot tidak ada di OpenAPI Nest, sehingga skemanya ditulis di sini
 * (kontrak-chatbot.md 5.2). Event yang tidak cocok skema diabaikan.
 */
const cartOperationSchema = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('tambah'),
    menuItemId: z.string(),
    optionChoiceIds: z.array(z.string()),
    note: z.string(),
    quantity: z.number().int().min(1).max(20),
  }),
  z.object({
    op: z.literal('ubah'),
    lineId: z.string(),
    quantity: z.number().int().min(1).max(20).optional(),
    optionChoiceIds: z.array(z.string()).optional(),
    note: z.string().optional(),
  }),
  z.object({ op: z.literal('hapus'), lineId: z.string() }),
])

const menuCardSchema = z.object({
  judul: z.string(),
  menuItemIds: z.array(z.string()).max(5),
})

const quickReplySchema = z.object({ id: z.string(), label: z.string() })

const chatEventSchema = z.discriminatedUnion('event', [
  z.object({ event: z.literal('teks'), data: z.object({ delta: z.string() }) }),
  // Langkah yang sedang dikerjakan asisten, mis. "Mencari menu…", sampai teks datang.
  z.object({
    event: z.literal('status'),
    data: z.object({ teks: z.string().max(60) }),
  }),
  z.object({
    event: z.literal('tombol_cepat'),
    data: z.object({ pilihan: z.array(quickReplySchema).max(6) }),
  }),
  z.object({ event: z.literal('kartu_menu'), data: menuCardSchema }),
  z.object({
    event: z.literal('keranjang_berubah'),
    data: z.object({ operasi: z.array(cartOperationSchema) }),
  }),
  z.object({
    event: z.literal('selesai'),
    data: z.object({ messageId: z.string() }),
  }),
  z.object({
    event: z.literal('galat'),
    data: z.object({ kode: z.string(), pesan: z.string() }),
  }),
])

const historySchema = z.object({
  pesan: z.array(
    z.object({
      peran: z.enum(['pengguna', 'asisten']),
      teks: z.string(),
      kartu: z.array(menuCardSchema),
    }),
  ),
})

const errorSchema = z.object({ kode: z.string(), pesan: z.string() })

export type CartOperation = z.infer<typeof cartOperationSchema>
export type ChatEvent = z.infer<typeof chatEventSchema>
export type MenuCardEvent = z.infer<typeof menuCardSchema>
export type QuickReply = z.infer<typeof quickReplySchema>
export type ChatHistory = z.infer<typeof historySchema>['pesan']

export const chatbotKeys = {
  all: ['chatbot'] as const,
  history: (tableToken: string) =>
    [...chatbotKeys.all, 'history', tableToken] as const,
}

export class ChatbotError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ChatbotError'
  }
}

export async function createChatSession(
  tableToken: string,
  previousToken?: string,
) {
  try {
    const response = await apiClient.post<{ data: ChatSession }>(
      `/api/v1/public/tables/${encodeURIComponent(tableToken)}/chat-sessions`,
      previousToken ? { previousToken } : {},
    )
    return response.data.data
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error
    const body = error.response?.data as
      { error?: { code?: string; message?: string } } | undefined
    throw new ChatbotError(
      body?.error?.code ?? 'NETWORK_ERROR',
      body?.error?.message ?? 'Asisten belum dapat dihubungi.',
      error.response?.status ?? 0,
    )
  }
}

export async function getChatHistory(tableToken: string, session: ChatSession) {
  const response = await fetch(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}/chat/history`,
    {
      headers: { Authorization: `Bearer ${session.token}` },
    },
  )
  if (!response.ok) throw await responseError(response)
  const json = (await response.json()) as { data?: unknown }
  const data = json.data ?? json
  return historySchema.parse(data).pesan
}

export interface ChatMessageInput {
  message: string
  cart: Array<{
    id: string
    menuItemId: string
    optionChoiceIds: string[]
    note: string
    quantity: number
  }>
  quickReplyId?: string | undefined
  clientMessageId: string
}

/**
 * Kirim pesan dan baca balasan SSE. Memakai fetch + ReadableStream (bukan EventSource)
 * karena butuh metode POST dan header Authorization.
 */
export async function streamChatMessage(
  tableToken: string,
  session: ChatSession,
  input: ChatMessageInput,
  onEvent: (event: ChatEvent) => void,
  signal?: AbortSignal,
) {
  const response = await fetch(
    `/api/v1/public/tables/${encodeURIComponent(tableToken)}/chat/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      signal: signal ?? null,
    },
  )
  if (!response.ok || !response.body) throw await responseError(response)

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += value
    let boundary = buffer.indexOf('\n\n')
    while (boundary >= 0) {
      const event = parseSseBlock(buffer.slice(0, boundary))
      buffer = buffer.slice(boundary + 2)
      if (event) onEvent(event)
      boundary = buffer.indexOf('\n\n')
    }
  }
}

function parseSseBlock(block: string): ChatEvent | null {
  let name = ''
  const data: string[] = []
  for (const line of block.split('\n')) {
    // Baris komentar (`: ping`) adalah heartbeat.
    if (line.startsWith('event:')) name = line.slice(6).trim()
    else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
  }
  if (!name || data.length === 0) return null
  try {
    const parsed = chatEventSchema.safeParse({
      event: name,
      data: JSON.parse(data.join('\n')),
    })
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

async function responseError(response: Response) {
  try {
    const body = errorSchema.safeParse(await response.json())
    if (body.success) {
      return new ChatbotError(body.data.kode, body.data.pesan, response.status)
    }
  } catch {
    // Badan respons bukan JSON; pakai pesan umum.
  }
  return new ChatbotError(
    'UPSTREAM_UNAVAILABLE',
    'Asisten sedang tidak tersedia.',
    response.status,
  )
}
