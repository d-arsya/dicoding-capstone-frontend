import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Leaf, LockKeyhole, MessageCircleQuestion } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  useCreatePublicOrder,
  usePublicCatalog,
  usePublicTable,
  useTodayOrders,
} from '#/hooks/use-public-ordering'
import type { MenuItem, PublicTable } from '#/lib/api/public-ordering'
import type { CartOperation } from '#/lib/api/chatbot'
import { apiErrorMessage } from '#/lib/api/errors'
import { useMediaQuery } from '#/lib/use-media-query'
import { cn } from '#/lib/utils'
import {
  applyCartOperations,
  calculateTotals,
  cartLineId,
  findMenuItem,
  loadCart,
  reconcileCart,
  saveCart,
} from './cart'
import type { CartLine } from './cart'
import { ChatWidget } from './chat-widget'
import { useChatSession } from '#/hooks/use-chatbot'
import { useRecordRecommendationEvents } from '#/hooks/use-recommendation'
import { checkoutSchema } from './customer-ordering.schema'
import type { CheckoutValues } from './customer-ordering.schema'
import { CartDrawer } from './components/cart-drawer'
import { CartPanel } from './components/cart-panel'
import { CheckoutForm } from './components/checkout-form'
import { ItemSheet } from './components/item-sheet'
import { MenuList } from './components/menu-list'
import { RecommendationStrip } from './components/recommendation-strip'
import { recommendationSession } from './recommendation-session'
import { TodayOrders } from './components/today-orders'

type CustomerMenuPageProps = { tableToken: string }

export function CustomerMenuPage({ tableToken }: CustomerMenuPageProps) {
  const navigate = useNavigate()
  const [lines, setLines] = useState<CartLine[]>(() => loadCart(tableToken))
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [editingLine, setEditingLine] = useState<CartLine | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  // Pemilih opsi dibuka dari kartu menu di chat: kembali ke chat setelah selesai.
  const [returnToChat, setReturnToChat] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  // Id rekomendasi untuk menu yang dibuka dari kartu rekomendasi lalu dipilih opsinya.
  const [pendingRecommendation, setPendingRecommendation] = useState<
    string | null
  >(null)
  const [session] = useState(recommendationSession)
  const recommendationEvents = useRecordRecommendationEvents(tableToken)
  const sendRecommendationEvents = recommendationEvents.mutate

  const chat = useChatSession(tableToken)
  // Mulai tablet, panel chat menempel di kanan dan menu tetap bisa dipakai.
  const docked = useMediaQuery('(min-width: 768px)')
  const chatDocked = docked && chatOpen

  const table = usePublicTable(tableToken)
  const catalog = usePublicCatalog(tableToken)
  const todayOrders = useTodayOrders(catalog.data)
  const createOrder = useCreatePublicOrder(
    tableToken,
    catalog.data?.restaurantId,
  )
  const checkoutForm = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onTouched',
    defaultValues: {
      customerName: '',
      customerPhone: '',
      paymentMethod: 'cash',
    },
  })

  useEffect(() => saveCart(tableToken, lines), [lines, tableToken])

  useEffect(() => {
    if (!catalog.data) return
    const reconciled = reconcileCart(lines, catalog.data)
    if (reconciled.removed > 0) {
      setLines(reconciled.lines)
      toast.warning(
        `${reconciled.removed} item dihapus karena menu atau pilihan sudah berubah.`,
      )
    }
  }, [catalog.data]) // Cart only needs reconciliation when a fresh catalog arrives.

  useEffect(() => {
    if (!activeCategory && catalog.data?.categories[0]) {
      setActiveCategory(catalog.data.categories[0].id)
    }
  }, [activeCategory, catalog.data])

  if (table.isPending || catalog.isPending) return <MenuLoading />

  if (table.isError || catalog.isError) {
    return (
      <PublicPage>
        <BrandHeader />
        <FeedbackState
          className="mx-auto mt-20 max-w-md"
          variant="error"
          title="QR meja tidak dapat digunakan"
          description="Kode mungkin sudah diganti, meja sedang nonaktif, atau restoran belum siap menerima pesanan. Minta bantuan staf restoran."
          action={
            <Button
              variant="outline"
              onClick={() => {
                void table.refetch()
                void catalog.refetch()
              }}
            >
              Coba lagi
            </Button>
          }
        />
      </PublicPage>
    )
  }

  const itemCount = lines.reduce((total, line) => total + line.quantity, 0)
  const totals = calculateTotals(lines, catalog.data)
  const qrisMethod = catalog.data.paymentMethods.find(
    (method) => method.method === 'qris',
  )
  const openOrder = (trackingToken: string) =>
    void navigate({
      to: '/orders/$orderToken',
      params: { orderToken: trackingToken },
    })

  function saveLine(saved: CartLine) {
    const line = pendingRecommendation
      ? { ...saved, recommendationRequestId: pendingRecommendation }
      : saved
    if (pendingRecommendation)
      sendRecommendationEvents([
        {
          requestId: pendingRecommendation,
          menuItemId: line.menuItemId,
          type: 'tambah',
        },
      ])
    setLines((current) => {
      const withoutEdited = editingLine
        ? current.filter((candidate) => candidate.id !== editingLine.id)
        : current
      const existing = withoutEdited.find(
        (candidate) => candidate.id === line.id,
      )
      if (!existing) return [...withoutEdited, line]
      return withoutEdited.map((candidate) =>
        candidate.id === line.id
          ? {
              ...candidate,
              quantity: Math.min(20, candidate.quantity + line.quantity),
            }
          : candidate,
      )
    })
    closeConfigurator()
  }

  function closeConfigurator() {
    setSelectedItem(null)
    setEditingLine(null)
    setPendingRecommendation(null)
    if (returnToChat) {
      setReturnToChat(false)
      setChatOpen(true)
    }
  }

  function applyChatOperations(operations: CartOperation[]) {
    const currentCatalog = catalog.data
    if (!currentCatalog) return
    // Updater fungsional menerapkan operasi pada keranjang terkini (kontrak 4.1);
    // pratinjau dari render ini hanya untuk pemberitahuan.
    setLines(
      (current) =>
        applyCartOperations(current, operations, currentCatalog).lines,
    )
    const preview = applyCartOperations(lines, operations, currentCatalog)
    if (preview.removed > 0) {
      toast.warning(
        `${preview.removed} item tidak bisa ditambahkan karena menu berubah.`,
      )
    }
    if (preview.unknownMenu) {
      // Chatbot memakai menu yang belum ada di katalog lokal: muat ulang lalu cocokkan.
      void catalog.refetch().then(({ data }) => {
        if (data) setLines((current) => reconcileCart(current, data).lines)
      })
    }
  }

  function addRecommended(item: MenuItem, requestId: string) {
    if (item.optionGroups.some((group) => group.minSelections > 0)) {
      setCartOpen(false)
      setEditingLine(null)
      setPendingRecommendation(requestId)
      setSelectedItem(item)
      return
    }
    const line: CartLine = {
      id: cartLineId(item.id, [], ''),
      menuItemId: item.id,
      optionChoiceIds: [],
      note: '',
      quantity: 1,
      recommendationRequestId: requestId,
    }
    setLines((current) =>
      current.some((candidate) => candidate.id === line.id)
        ? current.map((candidate) =>
            candidate.id === line.id
              ? {
                  ...candidate,
                  quantity: Math.min(20, candidate.quantity + 1),
                  recommendationRequestId:
                    candidate.recommendationRequestId ?? requestId,
                }
              : candidate,
          )
        : [...current, line],
    )
    sendRecommendationEvents([
      { requestId, menuItemId: item.id, type: 'tambah' },
    ])
    toast.success(`${item.name} ditambahkan ke keranjang.`)
  }

  function addFromChat(item: MenuItem) {
    if (item.optionGroups.some((group) => group.minSelections > 0)) {
      // Di HP pemilih opsi menggantikan panel chat sementara; di layar lebar chat tetap terbuka.
      if (!docked) {
        setChatOpen(false)
        setReturnToChat(true)
      }
      setEditingLine(null)
      setSelectedItem(item)
      return
    }
    const line: CartLine = {
      id: cartLineId(item.id, [], ''),
      menuItemId: item.id,
      optionChoiceIds: [],
      note: '',
      quantity: 1,
    }
    setLines((current) =>
      current.some((candidate) => candidate.id === line.id)
        ? current.map((candidate) =>
            candidate.id === line.id
              ? { ...candidate, quantity: Math.min(20, candidate.quantity + 1) }
              : candidate,
          )
        : [...current, line],
    )
    toast.success(`${item.name} ditambahkan ke keranjang.`)
  }

  const submitOrder = checkoutForm.handleSubmit((values) =>
    createOrder.mutate(
      {
        customerName: values.customerName.trim() || undefined,
        customerPhone: values.customerPhone,
        paymentMethod: values.paymentMethod,
        items: lines.map((line) => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          ...(line.note ? { note: line.note } : {}),
          optionChoiceIds: line.optionChoiceIds,
          ...(line.recommendationRequestId
            ? { recommendationRequestId: line.recommendationRequestId }
            : {}),
        })),
        ...(session ? { recommendationSession: session } : {}),
      },
      {
        onSuccess: (order) => {
          setLines([])
          setCartOpen(false)
          openOrder(order.trackingToken)
        },
      },
    ),
  )

  const checkout = (
    <CartPanel
      table={table.data}
      catalog={catalog.data}
      lines={lines}
      totals={totals}
      onQuantityChange={(id, quantity) =>
        setLines((current) =>
          quantity === 0
            ? current.filter((line) => line.id !== id)
            : current.map((line) =>
                line.id === id ? { ...line, quantity } : line,
              ),
        )
      }
      onEdit={(line) => {
        const item = findMenuItem(catalog.data, line.menuItemId)
        if (!item) return
        setEditingLine(line)
        setSelectedItem(item)
        setCartOpen(false)
      }}
      onRemove={(id) =>
        setLines((current) => current.filter((line) => line.id !== id))
      }
    >
      {lines.length > 0 ? (
        <RecommendationStrip
          className="mb-4"
          tableToken={tableToken}
          catalog={catalog.data}
          params={{
            surface: 'keranjang',
            cart: [...new Set(lines.map((line) => line.menuItemId))].sort(),
            session,
          }}
          title="Cocok ditambah"
          onAdd={addRecommended}
          onEvents={sendRecommendationEvents}
        />
      ) : null}
      <CheckoutForm
        form={checkoutForm}
        qrisMethod={qrisMethod}
        error={
          createOrder.isError
            ? apiErrorMessage(
                createOrder.error,
                'Pesanan belum dapat dibuat. Coba lagi.',
              )
            : null
        }
        submitting={createOrder.isPending}
        disabled={lines.length === 0}
        grandTotal={totals.grandTotal}
        onSubmit={() => {
          createOrder.reset()
          void submitOrder()
        }}
      />
    </CartPanel>
  )

  return (
    <PublicPage>
      <div className={cn(chatDocked && 'md:pr-(--chat-panel-width)')}>
        <BrandHeader
          restaurantName={catalog.data.restaurantName}
          table={table.data}
          chatOpen={chatOpen}
          onToggleChat={
            chat.availability === 'ready'
              ? () => setChatOpen((current) => !current)
              : undefined
          }
        />
        {/* Saat panel chat menempel, kolom checkout diganti bar keranjang (desain layar lebar). */}
        <main
          className={cn(
            'mx-auto grid w-full max-w-6xl gap-5 px-4 pb-28 pt-5 lg:px-6',
            !chatDocked && 'lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-8',
          )}
        >
          <section className="min-w-0">
            <div className="rounded-[var(--radius-2xl)] bg-primary p-5 text-primary-foreground">
              <p className="text-[11px] font-bold tracking-[0.14em] text-secondary uppercase">
                Pesan dari meja
              </p>
              <h1 className="mt-2 text-[26px] font-bold">Selamat datang!</h1>
              <p className="mt-1 text-[13px] leading-5 text-white/75">
                Pilih menu, kirim pesanan, lalu ikuti petunjuk pembayaran.
              </p>
            </div>

            {todayOrders.length > 0 ? (
              <TodayOrders orders={todayOrders} onOpen={openOrder} />
            ) : null}

            {search.trim() ? null : (
              <RecommendationStrip
                className="mt-5"
                tableToken={tableToken}
                catalog={catalog.data}
                params={{ surface: 'menu', cart: [], session }}
                title="Pilihan untuk kamu"
                onAdd={addRecommended}
                onEvents={sendRecommendationEvents}
              />
            )}

            <MenuList
              categories={catalog.data.categories}
              lines={lines}
              search={search}
              activeCategory={search.trim() ? null : activeCategory}
              onSearchChange={setSearch}
              onCategoryChange={(categoryId) => {
                setSearch('')
                setActiveCategory(categoryId)
              }}
              onSelect={(item) => {
                setEditingLine(null)
                setSelectedItem(item)
              }}
            />
          </section>

          <aside className={cn('hidden', !chatDocked && 'lg:block')}>
            <div className="sticky top-5">{checkout}</div>
          </aside>
        </main>
      </div>

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        tableName={table.data.name}
        itemCount={itemCount}
        grandTotal={totals.grandTotal}
        chatDocked={chatDocked}
      >
        {checkout}
      </CartDrawer>

      <ChatWidget
        chat={chat}
        catalog={catalog.data}
        lines={lines}
        open={chatOpen}
        onOpenChange={setChatOpen}
        raised={itemCount > 0}
        docked={docked}
        cartSummary={{ itemCount, grandTotal: totals.grandTotal }}
        onCartOperations={applyChatOperations}
        onAddMenuItem={addFromChat}
        onOpenCart={() => {
          setChatOpen(false)
          setCartOpen(true)
        }}
      />

      <ItemSheet
        item={selectedItem}
        editingLine={editingLine}
        cartQuantity={itemCount - (editingLine?.quantity ?? 0)}
        onClose={closeConfigurator}
        onSave={saveLine}
      />
    </PublicPage>
  )
}

type BrandHeaderProps = {
  restaurantName?: string | undefined
  table?: PublicTable | undefined
  chatOpen?: boolean | undefined
  /** Ada hanya bila chatbot tersedia; di HP diganti tombol mengambang. */
  onToggleChat?: (() => void) | undefined
}

function BrandHeader({
  restaurantName,
  table,
  chatOpen = false,
  onToggleChat,
}: BrandHeaderProps) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 lg:px-6">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary text-secondary">
          <Leaf aria-hidden="true" className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold">
            {restaurantName ?? 'Tumbass'}
          </span>
          <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            <span>Powered by</span>
            <img
              src="/logo/logo_color_transparent.png"
              alt="Tumbass"
              className="h-3 w-auto"
            />
          </span>
        </span>
        {table ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-2 text-[11px] font-bold">
            <LockKeyhole aria-hidden="true" className="size-3.5" />
            {table.name}
          </span>
        ) : null}
        {onToggleChat ? (
          <button
            type="button"
            aria-expanded={chatOpen}
            className="hidden h-10 items-center gap-2 rounded-full bg-primary py-1 pr-4 pl-1 text-[13px] font-semibold text-primary-foreground hover:bg-(--primary-hover) md:inline-flex"
            onClick={onToggleChat}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <MessageCircleQuestion aria-hidden="true" className="size-4" />
            </span>
            Tanya kami
          </button>
        ) : null}
      </div>
    </header>
  )
}

function PublicPage({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">{children}</div>
  )
}

function MenuLoading() {
  return (
    <PublicPage>
      <BrandHeader />
      <main className="mx-auto max-w-6xl px-4 py-5 lg:px-6">
        <Skeleton className="h-32 rounded-[var(--radius-2xl)]" />
        <Skeleton className="mt-4 h-12 rounded-full" />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton
              key={index}
              className="h-64 rounded-[var(--radius-2xl)]"
            />
          ))}
        </div>
      </main>
    </PublicPage>
  )
}
