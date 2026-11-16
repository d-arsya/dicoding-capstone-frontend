import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { MessageCircle, Plus, RotateCcw, SendHorizontal } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { ImageWithFallback } from '#/components/ui/image-with-fallback'
import { InputField } from '#/components/ui/input'
import { Drawer } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import {
  ChatbotError,
  getChatHistory,
  streamChatMessage,
} from '#/lib/api/chatbot'
import type {
  CartOperation,
  ChatEvent,
  MenuCardEvent,
  QuickReply,
} from '#/lib/api/chatbot'
import type { MenuItem, PublicCatalog } from '#/lib/api/public-ordering'
import { findMenuItem } from './cart'
import type { CartLine } from './cart'
import { useChatSession } from './use-chat-session'

const MAX_MESSAGE_LENGTH = 500
// Galat layanan berturut-turut sebelum widget disembunyikan (kontrak-chatbot.md 6).
const MAX_UPSTREAM_FAILURES = 2
const STARTER_REPLIES: QuickReply[] = [
  { id: 'mulai-rekomendasi', label: 'Rekomendasi hari ini' },
  { id: 'mulai-minuman', label: 'Ada minuman apa?' },
]

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

interface UserMessage {
  kind: 'user'
  id: string
  text: string
}

interface AssistantMessage {
  kind: 'assistant'
  id: string
  text: string
  cards: MenuCardEvent[]
  cartChanges: string[]
  quickReplies: QuickReply[]
  error?: string
  retry?: PendingMessage
  streaming: boolean
}

type ChatMessage = UserMessage | AssistantMessage

interface PendingMessage {
  text: string
  quickReplyId?: string
  clientMessageId: string
}

interface ChatWidgetProps {
  tableToken: string
  catalog: PublicCatalog
  lines: CartLine[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Tombol diangkat agar tidak menutupi bar keranjang di layar kecil. */
  raised: boolean
  onCartOperations: (operations: CartOperation[]) => void
  onAddMenuItem: (item: MenuItem) => void
  onOpenCart: () => void
}

export function ChatWidget({
  tableToken,
  catalog,
  lines,
  open,
  onOpenChange,
  raised,
  onCartOperations,
  onAddMenuItem,
  onOpenCart,
}: ChatWidgetProps) {
  const chat = useChatSession(tableToken)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const linesRef = useRef(lines)
  const failuresRef = useRef(0)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    linesRef.current = lines
  }, [lines])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, open])

  useEffect(() => {
    // Riwayat dimuat sekali saat panel pertama dibuka, hanya bila sesi lama ada.
    if (!open || historyLoaded || chat.availability !== 'ready') return
    setHistoryLoaded(true)
    if (!chat.hadSession) return
    void chat
      .getSession()
      .then(getChatHistory)
      .then((history) =>
        setMessages((current) => [
          ...history.map((entry, index): ChatMessage =>
            entry.peran === 'pengguna'
              ? { kind: 'user', id: `riwayat-${index}`, text: entry.teks }
              : {
                  kind: 'assistant',
                  id: `riwayat-${index}`,
                  text: entry.teks,
                  cards: entry.kartu,
                  cartChanges: [],
                  quickReplies: [],
                  streaming: false,
                },
          ),
          ...current,
        ]),
      )
      .catch(() => {
        // Riwayat hanya pelengkap; percakapan baru tetap bisa dimulai.
      })
  }, [chat, historyLoaded, open])

  if (chat.availability !== 'ready') return null

  function updateAssistant(
    id: string,
    update: (message: AssistantMessage) => AssistantMessage,
  ) {
    setMessages((current) =>
      current.map((message) =>
        message.kind === 'assistant' && message.id === id
          ? update(message)
          : message,
      ),
    )
  }

  function handleEvent(replyId: string, event: ChatEvent) {
    switch (event.event) {
      case 'teks':
        updateAssistant(replyId, (message) => ({
          ...message,
          text: message.text + event.data.delta,
        }))
        break
      case 'kartu_menu':
        updateAssistant(replyId, (message) => ({
          ...message,
          cards: [...message.cards, event.data],
        }))
        break
      case 'tombol_cepat':
        updateAssistant(replyId, (message) => ({
          ...message,
          quickReplies: event.data.pilihan,
        }))
        break
      case 'keranjang_berubah': {
        const summary = describeOperations(
          event.data.operasi,
          linesRef.current,
          catalog,
        )
        onCartOperations(event.data.operasi)
        updateAssistant(replyId, (message) => ({
          ...message,
          cartChanges: summary,
        }))
        break
      }
      case 'galat':
        throw new ChatbotError(event.data.kode, event.data.pesan, 200)
      case 'selesai':
        break
    }
  }

  async function send(pending: PendingMessage, allowRenew = true) {
    const replyId = `balasan-${pending.clientMessageId}`
    setBusy(true)
    setMessages((current) => [
      ...current
        .filter((message) => message.id !== replyId)
        .map((message) =>
          message.kind === 'assistant'
            ? { ...message, quickReplies: [], retry: undefined }
            : message,
        ),
      ...(current.some((message) => message.id === `kirim-${replyId}`)
        ? []
        : [
            {
              kind: 'user',
              id: `kirim-${replyId}`,
              text: pending.text,
            } satisfies UserMessage,
          ]),
      {
        kind: 'assistant',
        id: replyId,
        text: '',
        cards: [],
        cartChanges: [],
        quickReplies: [],
        streaming: true,
      },
    ])
    try {
      const session = await chat.getSession()
      await streamChatMessage(
        session,
        {
          message: pending.text,
          // Snapshot keranjang terkini; perubahan di layar tetap diterapkan belakangan.
          cart: linesRef.current,
          quickReplyId: pending.quickReplyId,
          clientMessageId: pending.clientMessageId,
        },
        (event) => handleEvent(replyId, event),
      )
      failuresRef.current = 0
      updateAssistant(replyId, (message) => ({
        ...message,
        streaming: false,
      }))
    } catch (error) {
      const code = error instanceof ChatbotError ? error.code : 'NETWORK_ERROR'
      if (allowRenew && code === 'TOKEN_EXPIRED') {
        // Perpanjang token lalu kirim ulang dengan clientMessageId yang sama.
        await chat.getSession({ renew: true }).catch(() => undefined)
        return send(pending, false)
      }
      if (code === 'TOKEN_INVALID') chat.resetSession()
      if (code === 'CHATBOT_DISABLED') {
        chat.markUnavailable()
        onOpenChange(false)
        return
      }
      const upstream =
        code === 'UPSTREAM_UNAVAILABLE' || code === 'NETWORK_ERROR'
      if (upstream) failuresRef.current += 1
      if (failuresRef.current >= MAX_UPSTREAM_FAILURES) {
        chat.markUnavailable()
      }
      updateAssistant(replyId, (message) => ({
        ...message,
        streaming: false,
        error: errorMessage(code, error),
        retry:
          upstream && failuresRef.current < MAX_UPSTREAM_FAILURES
            ? pending
            : undefined,
      }))
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    setDraft('')
    void send({ text, clientMessageId: crypto.randomUUID() })
  }

  function chooseReply(reply: QuickReply) {
    if (busy) return
    void send({
      text: reply.label,
      quickReplyId: reply.id,
      clientMessageId: crypto.randomUUID(),
    })
  }

  const last = messages.at(-1)
  const starter = messages.length === 0

  return (
    <>
      <button
        type="button"
        aria-label="Buka asisten pemesanan"
        className={cn(
          'fixed right-4 z-30 flex size-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-[var(--shadow-elevated)] transition-transform hover:scale-105 lg:bottom-6',
          raised ? 'bottom-24' : 'bottom-5',
        )}
        onClick={() => onOpenChange(true)}
      >
        <MessageCircle aria-hidden="true" className="size-6" />
      </button>

      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        title="Asisten pesanan"
        description="Bantu pilih menu dan isi keranjang. Pesanan tetap Anda kirim sendiri."
      >
        <div className="flex h-[min(60vh,560px)] flex-col md:h-[calc(100vh-200px)]">
          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto pr-1"
            aria-live="polite"
          >
            {starter ? (
              <AssistantBubble
                message={{
                  kind: 'assistant',
                  id: 'sapaan',
                  text: 'Hai! Mau pesan apa? Aku bisa kasih rekomendasi atau langsung masukkan menu ke keranjang.',
                  cards: [],
                  cartChanges: [],
                  quickReplies: STARTER_REPLIES,
                  streaming: false,
                }}
                catalog={catalog}
                showQuickReplies={!busy}
                onQuickReply={chooseReply}
                onAddMenuItem={onAddMenuItem}
                onOpenCart={onOpenCart}
                onRetry={() => undefined}
              />
            ) : null}
            {messages.map((message) =>
              message.kind === 'user' ? (
                <p
                  key={message.id}
                  className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[13px] leading-5 whitespace-pre-wrap text-primary-foreground"
                >
                  {message.text}
                </p>
              ) : (
                <AssistantBubble
                  key={message.id}
                  message={message}
                  catalog={catalog}
                  showQuickReplies={!busy && message === last}
                  onQuickReply={chooseReply}
                  onAddMenuItem={onAddMenuItem}
                  onOpenCart={onOpenCart}
                  onRetry={(pending) => void send(pending)}
                />
              ),
            )}
          </div>

          <form className="mt-4 flex items-center gap-2" onSubmit={submit}>
            <InputField
              id="chat-message"
              aria-label="Tulis pesan"
              value={draft}
              maxLength={MAX_MESSAGE_LENGTH}
              autoComplete="off"
              placeholder="Contoh: nasi goreng 2, pedas"
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button
              type="submit"
              size="icon"
              className="size-11 shrink-0 border-none bg-primary text-primary-foreground hover:bg-[var(--primary-hover)]"
              aria-label="Kirim pesan"
              disabled={busy || !draft.trim()}
            >
              <SendHorizontal />
            </Button>
          </form>
        </div>
      </Drawer>
    </>
  )
}

function AssistantBubble({
  message,
  catalog,
  showQuickReplies,
  onQuickReply,
  onAddMenuItem,
  onOpenCart,
  onRetry,
}: {
  message: AssistantMessage
  catalog: PublicCatalog
  showQuickReplies: boolean
  onQuickReply: (reply: QuickReply) => void
  onAddMenuItem: (item: MenuItem) => void
  onOpenCart: () => void
  onRetry: (pending: PendingMessage) => void
}) {
  const waiting = message.streaming && !message.text && !message.cards.length
  return (
    <div className="max-w-[92%] space-y-2">
      {message.text || waiting ? (
        <p className="rounded-2xl rounded-bl-md bg-primary-soft px-4 py-2.5 text-[13px] leading-5 whitespace-pre-wrap">
          {/* Teks model dirender sebagai teks biasa, tanpa HTML/Markdown. */}
          {waiting ? (
            <span className="text-muted-foreground">Sedang mengetik…</span>
          ) : (
            message.text
          )}
        </p>
      ) : null}

      {message.cards.map((card, index) => (
        <MenuCards
          key={`${card.judul}-${index}`}
          card={card}
          catalog={catalog}
          onAddMenuItem={onAddMenuItem}
        />
      ))}

      {message.cartChanges.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border px-3 py-2 text-[12px]">
          <span className="font-semibold text-success-foreground">
            {message.cartChanges.join(' · ')}
          </span>
          <button
            type="button"
            className="font-semibold text-primary underline underline-offset-2"
            onClick={onOpenCart}
          >
            Lihat keranjang
          </button>
        </div>
      ) : null}

      {message.error ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-danger-soft px-4 py-2.5 text-[12px] text-danger-foreground">
          <span>{message.error}</span>
          {message.retry ? (
            <button
              type="button"
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
              onClick={() => message.retry && onRetry(message.retry)}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" /> Coba lagi
            </button>
          ) : null}
        </div>
      ) : null}

      {showQuickReplies && message.quickReplies.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {message.quickReplies.map((reply) => (
            <button
              key={reply.id}
              type="button"
              className="h-9 rounded-full border border-secondary bg-card px-4 text-[12px] font-semibold hover:bg-secondary-soft"
              onClick={() => onQuickReply(reply)}
            >
              {reply.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function MenuCards({
  card,
  catalog,
  onAddMenuItem,
}: {
  card: MenuCardEvent
  catalog: PublicCatalog
  onAddMenuItem: (item: MenuItem) => void
}) {
  // Data kartu (harga, gambar, ketersediaan) selalu dari katalog lokal, bukan dari model.
  const items = card.menuItemIds
    .map((id) => findMenuItem(catalog, id))
    .filter((item): item is MenuItem => Boolean(item))
  if (items.length === 0) return null
  return (
    <section aria-label={card.judul}>
      <p className="mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
        {card.judul}
      </p>
      <div className="no-scrollbar -mr-1 flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => (
          <article
            key={item.id}
            className="w-36 shrink-0 overflow-hidden rounded-2xl border border-border bg-card"
          >
            <ImageWithFallback
              src={item.image?.url}
              alt={item.name}
              wrapperClassName="aspect-[4/3] w-full rounded-none"
            />
            <div className="p-2.5">
              <h3 className="line-clamp-2 min-h-8 text-[12px] leading-4 font-bold">
                {item.name}
              </h3>
              <div className="mt-2 flex items-center justify-between gap-1">
                <span className="text-[12px] font-bold">
                  {rupiah.format(item.price)}
                </span>
                {item.effectiveAvailable ? (
                  <Button
                    size="icon"
                    className="size-8"
                    aria-label={`Tambah ${item.name}`}
                    onClick={() => onAddMenuItem(item)}
                  >
                    <Plus />
                  </Button>
                ) : (
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-foreground">
                    Habis
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function describeOperations(
  operations: CartOperation[],
  lines: CartLine[],
  catalog: PublicCatalog,
) {
  const menuName = (menuItemId: string) =>
    findMenuItem(catalog, menuItemId)?.name ?? 'Menu'
  // lineId berformat `menuItemId|opsi|catatan` (cartLineId).
  const lineName = (lineId: string) =>
    menuName(
      lines.find((line) => line.id === lineId)?.menuItemId ??
        lineId.split('|')[0],
    )
  return operations.map((operation) => {
    if (operation.op === 'tambah') {
      return `+${operation.quantity} ${menuName(operation.menuItemId)}`
    }
    if (operation.op === 'hapus') return `${lineName(operation.lineId)} dihapus`
    return `${lineName(operation.lineId)} diubah`
  })
}

function errorMessage(code: string, error: unknown) {
  switch (code) {
    case 'RATE_LIMITED':
      return 'Terlalu banyak pesan. Tunggu sebentar, ya.'
    case 'TURN_IN_PROGRESS':
      return 'Balasan sebelumnya masih diproses.'
    case 'MESSAGE_TOO_LONG':
      return `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`
    case 'TOKEN_EXPIRED':
    case 'TOKEN_INVALID':
      return 'Sesi chat berakhir. Kirim ulang pesannya.'
    case 'UPSTREAM_UNAVAILABLE':
    case 'NETWORK_ERROR':
      return 'Asisten sedang bermasalah. Anda tetap bisa memesan lewat menu.'
    default:
      return error instanceof ChatbotError
        ? error.message
        : 'Pesan belum terkirim.'
  }
}
