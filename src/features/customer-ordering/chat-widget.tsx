import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Check,
  Leaf,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  ShoppingBag,
  X,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { ImageWithFallback } from '#/components/ui/image-with-fallback'
import { InputField } from '#/components/ui/input'
import { Drawer } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import { ChatbotError } from '#/lib/api/chatbot'
import { apiErrorMessage } from '#/lib/api/errors'
import type {
  CartOperation,
  ChatEvent,
  MenuCardEvent,
  QuickReply,
} from '#/lib/api/chatbot'
import type { MenuItem, PublicCatalog } from '#/lib/api/public-ordering'
import { findMenuItem } from './cart'
import type { CartLine } from './cart'
import { useChatHistory, useSendChatMessage } from '#/hooks/use-chatbot'
import type { ChatSessionHandle } from '#/hooks/use-chatbot'

const MAX_MESSAGE_LENGTH = 500
// Galat layanan berturut-turut sebelum widget disembunyikan (kontrak-chatbot.md 6).
const MAX_UPSTREAM_FAILURES = 2
const STARTER_REPLIES: QuickReply[] = [
  { id: 'mulai-rekomendasi', label: 'Rekomendasi hari ini' },
  { id: 'mulai-pedas', label: 'Menu yang pedas?' },
  { id: 'mulai-jam', label: 'Jam buka' },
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
  error?: string | undefined
  retry?: PendingMessage | undefined
  /** Langkah asisten saat ini (event `status`); hanya tampil selama streaming. */
  status?: string | undefined
  streaming: boolean
}

type ChatMessage = UserMessage | AssistantMessage

interface PendingMessage {
  text: string
  quickReplyId?: string | undefined
  clientMessageId: string
}

type ChatWidgetProps = {
  /** Sesi chat dari halaman, yang juga memakai ketersediaannya untuk tombol di header. */
  chat: ChatSessionHandle
  catalog: PublicCatalog
  lines: CartLine[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Tombol diangkat agar tidak menutupi bar keranjang di layar kecil. */
  raised: boolean
  /** Layar lebar: panel menempel di kanan tanpa menutup menu (desain tablet/desktop). */
  docked: boolean
  /** Ringkasan keranjang untuk bar di dalam panel chat (dihitung halaman, bukan model). */
  cartSummary: { itemCount: number; grandTotal: number }
  onCartOperations: (operations: CartOperation[]) => void
  onAddMenuItem: (item: MenuItem) => void
  onOpenCart: () => void
}

export function ChatWidget({
  chat,
  catalog,
  lines,
  open,
  onOpenChange,
  raised,
  docked,
  cartSummary,
  onCartOperations,
  onAddMenuItem,
  onOpenCart,
}: ChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [historyRequested, setHistoryRequested] = useState(false)
  const [historyShown, setHistoryShown] = useState(false)
  const linesRef = useRef(lines)
  const failuresRef = useRef(0)
  // Asisten gagal berulang: panel tetap terbuka dengan penjelasan, tombol chat
  // baru disembunyikan setelah panel ditutup (kontrak-chatbot.md 6).
  const [suspended, setSuspended] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const history = useChatHistory(chat, historyRequested)
  const sendMessage = useSendChatMessage(chat)

  useEffect(() => {
    linesRef.current = lines
  }, [lines])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, open])

  useEffect(() => {
    if (suspended && !open) chat.markUnavailable()
  }, [chat, open, suspended])

  useEffect(() => {
    // Riwayat dimuat sekali saat panel pertama dibuka, hanya bila sesi lama ada.
    if (open && chat.availability === 'ready') setHistoryRequested(true)
  }, [chat.availability, open])

  useEffect(() => {
    // Riwayat hanya pelengkap; bila gagal dimuat, percakapan baru tetap bisa dimulai.
    if (historyShown || !history.data) return
    setHistoryShown(true)
    const entries = history.data
    setMessages((current) => [
      ...entries.map((entry, index): ChatMessage =>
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
    ])
  }, [history.data, historyShown])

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
      case 'status':
        updateAssistant(replyId, (message) => ({
          ...message,
          status: event.data.teks,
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

  async function send(pending: PendingMessage) {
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
      await sendMessage(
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
      // useSendChatMessage sudah memperpanjang atau membuang sesi bila perlu.
      const code = error instanceof ChatbotError ? error.code : 'NETWORK_ERROR'
      if (code === 'CHATBOT_DISABLED') {
        onOpenChange(false)
        return
      }
      const upstream =
        code === 'UPSTREAM_UNAVAILABLE' || code === 'NETWORK_ERROR'
      if (upstream) failuresRef.current += 1
      if (failuresRef.current >= MAX_UPSTREAM_FAILURES) setSuspended(true)
      updateAssistant(replyId, (message) => ({
        ...message,
        streaming: false,
        error: apiErrorMessage(error, 'Pesan belum terkirim.'),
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
    if (busy || suspended) return
    void send({
      text: reply.label,
      quickReplyId: reply.id,
      clientMessageId: crypto.randomUUID(),
    })
  }

  const last = messages.at(-1)
  const starter = messages.length === 0

  const title = `Asisten ${catalog.restaurantName}`
  const subtitle = 'AI · menjawab dari menu dan info restoran'
  const avatar = (
    <span className="flex size-12 items-center justify-center rounded-full bg-primary text-secondary">
      <Leaf aria-hidden="true" className="size-5.5" />
    </span>
  )

  const body = (
    <>
      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto bg-background px-6 py-5 sm:px-8"
        aria-live="polite"
      >
        {starter ? (
          <AssistantBubble
            message={{
              kind: 'assistant',
              id: 'sapaan',
              text: 'Hai! Tanya soal menu, bahan, atau jam buka. Aku juga bisa bantu masukkan pesanan ke keranjang.',
              cards: [],
              cartChanges: [],
              quickReplies: STARTER_REPLIES,
              streaming: false,
            }}
            catalog={catalog}
            showQuickReplies={!busy}
            onQuickReply={chooseReply}
            onAddMenuItem={onAddMenuItem}
            onRetry={() => undefined}
          />
        ) : null}
        {messages.map((message) =>
          message.kind === 'user' ? (
            <p
              key={message.id}
              className="ml-auto w-fit max-w-[85%] rounded-(--radius-2xl) bg-primary px-5 py-3 text-[14px] leading-5.5 whitespace-pre-wrap text-primary-foreground"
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
              onRetry={(pending) => void send(pending)}
            />
          ),
        )}
      </div>

      <div className="border-t border-border bg-card px-6 pt-4 pb-3 sm:px-8">
        {/* Layar lebar: bar keranjang halaman tetap terlihat di kiri panel. */}
        {!docked && cartSummary.itemCount > 0 ? (
          <div className="mb-3 flex items-center gap-3 rounded-(--radius-2xl) bg-primary py-2 pr-2 pl-5 text-primary-foreground">
            <ShoppingBag aria-hidden="true" className="size-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-white/75">
                {cartSummary.itemCount} item
              </span>
              <span className="block text-[15px] font-bold">
                {rupiah.format(cartSummary.grandTotal)}
              </span>
            </span>
            <Button variant="secondary" size="sm" onClick={onOpenCart}>
              Lihat keranjang
            </Button>
          </div>
        ) : null}
        {suspended ? (
          <p
            role="status"
            className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger-foreground"
          >
            Asisten sedang tidak tersedia. Anda tetap bisa memesan lewat menu.
          </p>
        ) : (
          <form className="flex items-center gap-2" onSubmit={submit}>
            <InputField
              id="chat-message"
              aria-label="Tulis pesan"
              className="h-12 px-5"
              value={draft}
              maxLength={MAX_MESSAGE_LENGTH}
              autoComplete="off"
              placeholder="Tanya atau pesan menu…"
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button
              type="submit"
              size="icon"
              className="size-12 shrink-0 border-none bg-primary text-primary-foreground hover:bg-(--primary-hover)"
              aria-label="Kirim pesan"
              disabled={busy || !draft.trim()}
            >
              <Send />
            </Button>
          </form>
        )}
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          AI bisa keliru. Tanyakan alergi serius ke staf.
        </p>
      </div>
    </>
  )

  if (docked) {
    // Panel non-modal: menu dan keranjang di kiri tetap bisa dipakai saat chat terbuka.
    return open ? (
      <aside
        aria-label={title}
        className="fixed inset-y-0 right-0 z-40 flex w-(--chat-panel-width) flex-col border-l border-border bg-card shadow-(--shadow-elevated)"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onOpenChange(false)
        }}
      >
        <header className="flex items-center gap-3 px-6 py-4">
          {avatar}
          <span className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-bold">{title}</h2>
            <p className="truncate text-[12px] text-muted-foreground">
              {subtitle}
            </p>
          </span>
          <button
            type="button"
            aria-label="Tutup asisten"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted hover:bg-border"
            onClick={() => onOpenChange(false)}
          >
            <X aria-hidden="true" className="size-4.5" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col border-t border-border">
          {body}
        </div>
      </aside>
    ) : null
  }

  return (
    <>
      <button
        type="button"
        className={cn(
          'fixed right-4 z-30 flex h-14 items-center gap-3 rounded-full bg-card py-1.5 pr-6 pl-1.5 text-[15px] font-semibold text-foreground shadow-(--shadow-elevated) transition-transform hover:scale-[1.03]',
          raised ? 'bottom-24' : 'bottom-5',
        )}
        onClick={() => onOpenChange(true)}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-primary text-secondary">
          <MessageCircleQuestion aria-hidden="true" className="size-5.5" />
        </span>
        Tanya kami
      </button>

      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        icon={avatar}
        title={title}
        description={subtitle}
      >
        <div className="-mx-6 -mb-6 flex h-[min(68vh,620px)] flex-col border-t border-border sm:-mx-8 sm:-mb-8">
          {body}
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
  onRetry,
}: {
  message: AssistantMessage
  catalog: PublicCatalog
  showQuickReplies: boolean
  onQuickReply: (reply: QuickReply) => void
  onAddMenuItem: (item: MenuItem) => void
  onRetry: (pending: PendingMessage) => void
}) {
  const waiting = message.streaming && !message.text && !message.cards.length
  // Status langkah berikutnya setelah teks awal, mis. model bicara lalu mencari menu.
  const trailingStatus =
    message.streaming && !waiting ? message.status : undefined
  return (
    <div className="max-w-[90%] space-y-3">
      {message.text || waiting ? (
        <p className="w-fit rounded-xl border border-border bg-card px-5 py-3 text-[14px] leading-[22px] whitespace-pre-wrap">
          {/* Teks model dirender sebagai teks biasa, tanpa HTML/Markdown. */}
          {waiting ? (
            <span className="text-muted-foreground">
              {message.status ?? 'Sedang mengetik…'}
            </span>
          ) : (
            message.text
          )}
        </p>
      ) : null}
      {trailingStatus ? (
        <p className="text-[12px] text-muted-foreground">{trailingStatus}</p>
      ) : null}
      {message.cards.map((card, index) => (
        <MenuCards
          key={`${card.judul}-${index}`}
          card={card}
          catalog={catalog}
          onAddMenuItem={onAddMenuItem}
        />
      ))}
      {message.cartChanges.map((change, index) => (
        <p
          key={`${change}-${index}`}
          className="flex w-fit items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-[13px] font-semibold text-success-foreground"
        >
          <Check aria-hidden="true" className="size-4 shrink-0" />
          {change}
        </p>
      ))}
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
              className="h-10 rounded-full border border-border bg-card px-5 text-[13px] font-semibold hover:border-[var(--border-strong)] hover:bg-muted"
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
    <section aria-label={card.judul} className="space-y-2">
      <p className="text-[11px] font-semibold text-muted-foreground">
        {card.judul}
      </p>
      {items.map((item) => (
        <article
          key={item.id}
          className="flex w-full max-w-[340px] items-center gap-3 rounded-[var(--radius-xl)] bg-card p-3 shadow-(--shadow-soft)"
        >
          <ImageWithFallback
            src={item.image?.url}
            alt={item.name}
            wrapperClassName="size-14 shrink-0 rounded-[var(--radius-lg)] bg-primary-soft"
          />
          <span className="min-w-0 flex-1">
            <h3 className="truncate text-[14px] font-bold">{item.name}</h3>
            <span className="block text-[12px] text-muted-foreground">
              {rupiah.format(item.price)}
            </span>
          </span>
          {item.effectiveAvailable ? (
            <Button
              variant="secondary"
              size="sm"
              className="px-5"
              aria-label={`Tambah ${item.name}`}
              onClick={() => onAddMenuItem(item)}
            >
              Tambah
            </Button>
          ) : (
            <span className="rounded-full bg-danger-soft px-3 py-1 text-[11px] font-bold text-danger-foreground">
              Habis
            </span>
          )}
        </article>
      ))}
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
        lineId.split('|')[0] ??
        '',
    )
  return operations.map((operation) => {
    if (operation.op === 'tambah') {
      return `${operation.quantity} × ${menuName(operation.menuItemId)} masuk keranjang`
    }
    if (operation.op === 'hapus') {
      return `${lineName(operation.lineId)} dihapus dari keranjang`
    }
    return `${lineName(operation.lineId)} diubah di keranjang`
  })
}
