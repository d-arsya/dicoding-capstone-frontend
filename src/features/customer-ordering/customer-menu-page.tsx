import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  Banknote,
  Check,
  Leaf,
  LockKeyhole,
  MessageCircleQuestion,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  Utensils,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { ImageWithFallback } from '#/components/ui/image-with-fallback'
import { InputField, SearchInput, TextareaField } from '#/components/ui/input'
import { Drawer } from '#/components/ui/modal'
import { QuantityStepper } from '#/components/ui/quantity-stepper'
import { Skeleton } from '#/components/ui/skeleton'
import {
  applyCartOperations,
  checkoutAttempt,
  clearCheckoutAttempt,
  forgetOrder,
  findMenuItem,
  lineTotal,
  loadCart,
  loadStoredOrderTokens,
  rememberOrder,
  reconcileCart,
  saveCart,
  cartLineId,
} from './cart'
import type { CartLine } from './cart'
import { ChatWidget } from './chat-widget'
import { useChatSession } from './use-chat-session'
import type { CartOperation } from '#/lib/api/chatbot'
import { useMediaQuery } from '#/lib/use-media-query'
import { cn } from '#/lib/utils'
import {
  createPublicOrder,
  getPublicCatalog,
  getPublicOrder,
  publicOrderingError,
  publicOrderingKeys,
  resolvePublicTable,
} from '#/lib/api/public-ordering'
import type {
  CreateOrderInput,
  MenuItem,
  PublicOrder,
  PublicCatalog,
  PublicTable,
} from '#/lib/api/public-ordering'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function CustomerMenuPage({ tableToken }: { tableToken: string }) {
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
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'qris'>('cash')
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [todayOrders, setTodayOrders] = useState<PublicOrder[]>([])
  const chat = useChatSession(tableToken)
  // Mulai tablet, panel chat menempel di kanan dan menu tetap bisa dipakai.
  const docked = useMediaQuery('(min-width: 768px)')
  const chatDocked = docked && chatOpen

  const table = useQuery({
    queryKey: publicOrderingKeys.table(tableToken),
    queryFn: () => resolvePublicTable(tableToken),
    retry: 1,
  })
  const catalog = useQuery({
    queryKey: publicOrderingKeys.catalog(tableToken),
    queryFn: () => getPublicCatalog(tableToken),
    retry: 1,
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

  useEffect(() => {
    if (!catalog.data) return
    let disposed = false
    const restaurantId = catalog.data.restaurantId
    const timezone = catalog.data.timezone
    const tokens = loadStoredOrderTokens(restaurantId)
    if (tokens.length === 0) {
      setTodayOrders([])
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
    ).then((orders) => {
      if (disposed) return
      setTodayOrders(
        orders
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
  }, [catalog.data])

  const orderMutation = useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      const key = checkoutAttempt(tableToken, input)
      return createPublicOrder(tableToken, input, key)
    },
    onSuccess: (order) => {
      clearCheckoutAttempt(tableToken)
      if (catalog.data) {
        rememberOrder(catalog.data.restaurantId, order.trackingToken)
      }
      setLines([])
      setCartOpen(false)
      void navigate({
        to: '/orders/$orderToken',
        params: { orderToken: order.trackingToken },
      })
    },
    onError: (error) => {
      setCheckoutError(
        publicOrderingError(error, 'Pesanan belum dapat dibuat. Coba lagi.'),
      )
    },
  })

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

  const items = catalog.data.categories.flatMap((category) => category.items)
  const visibleItems = items.filter((item) => {
    const matchesCategory =
      !activeCategory || item.categoryId === activeCategory
    const query = search.trim().toLocaleLowerCase('id')
    const matchesSearch =
      !query ||
      item.name.toLocaleLowerCase('id').includes(query) ||
      item.description?.toLocaleLowerCase('id').includes(query)
    return matchesCategory && matchesSearch
  })
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0)
  const totals = calculateTotals(lines, catalog.data)
  const qrisEnabled = catalog.data.paymentMethods.some(
    (method) => method.method === 'qris' && method.enabled,
  )

  function saveLine(line: CartLine) {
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

  function submitOrder() {
    setCheckoutError(null)
    if (lines.length === 0) {
      setCheckoutError('Keranjang masih kosong.')
      return
    }
    if (!/^\+?[0-9 ()-]{8,20}$/.test(customerPhone.trim())) {
      setCheckoutError('Masukkan nomor telepon yang dapat dihubungi.')
      return
    }
    orderMutation.mutate({
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim(),
      paymentMethod,
      items: lines.map((line) => ({
        menuItemId: line.menuItemId,
        quantity: line.quantity,
        note: line.note || undefined,
        optionChoiceIds: line.optionChoiceIds,
      })),
    })
  }

  const checkout = (
    <CartCheckout
      table={table.data}
      catalog={catalog.data}
      lines={lines}
      totals={totals}
      customerName={customerName}
      customerPhone={customerPhone}
      paymentMethod={paymentMethod}
      qrisEnabled={qrisEnabled}
      error={checkoutError}
      submitting={orderMutation.isPending}
      onNameChange={setCustomerName}
      onPhoneChange={setCustomerPhone}
      onPaymentMethodChange={setPaymentMethod}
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
      onSubmit={submitOrder}
    />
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
            <div className="rounded-(--radius-2xl) bg-primary p-5 text-primary-foreground">
              <p className="text-[11px] font-bold tracking-[0.14em] text-secondary uppercase">
                Pesan dari meja
              </p>
              <h1 className="mt-2 text-[26px] font-bold">Selamat datang!</h1>
              <p className="mt-1 text-[13px] leading-5 text-white/75">
                Pilih menu, kirim pesanan, lalu ikuti petunjuk pembayaran.
              </p>
            </div>

            {todayOrders.length > 0 ? (
              <TodayOrders
                orders={todayOrders}
                onOpen={(trackingToken) =>
                  void navigate({
                    to: '/orders/$orderToken',
                    params: { orderToken: trackingToken },
                  })
                }
              />
            ) : null}

            <SearchInput
              className="mt-4 h-12 shadow-(--shadow-soft)"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari makanan atau minuman"
            />

            <div
              className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1"
              aria-label="Kategori menu"
            >
              {catalog.data.categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={activeCategory === category.id}
                  className={`h-10 shrink-0 rounded-full border px-5 text-[12px] font-semibold ${
                    activeCategory === category.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground'
                  }`}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.name}
                </button>
              ))}
            </div>

            {catalog.data.categories.length === 0 ? (
              <FeedbackState
                className="mt-5"
                title="Menu belum tersedia"
                description="Restoran belum menerbitkan menu aktif. Silakan minta bantuan staf."
              />
            ) : visibleItems.length === 0 ? (
              <FeedbackState
                className="mt-5"
                title="Menu tidak ditemukan"
                description="Coba kata kunci atau kategori lain."
              />
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {visibleItems.map((item) => {
                  const inCart = lines
                    .filter((line) => line.menuItemId === item.id)
                    .reduce((total, line) => total + line.quantity, 0)
                  return (
                    <MenuCard
                      key={item.id}
                      item={item}
                      inCart={inCart}
                      onSelect={() => {
                        if (!item.effectiveAvailable) return
                        setEditingLine(null)
                        setSelectedItem(item)
                      }}
                    />
                  )
                })}
              </div>
            )}
          </section>

          <aside className={cn('hidden', !chatDocked && 'lg:block')}>
            <div className="sticky top-5">{checkout}</div>
          </aside>
        </main>
      </div>

      {itemCount > 0 ? (
        <div
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card p-3',
            chatDocked ? 'md:right-(--chat-panel-width)' : 'lg:hidden',
          )}
        >
          <Button
            className="w-full justify-between px-5"
            onClick={() => setCartOpen(true)}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag /> {itemCount} item
            </span>
            <span>{rupiah.format(totals.grandTotal)}</span>
          </Button>
        </div>
      ) : null}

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

      <Drawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        title="Pesanan Anda"
        description={`${table.data.name} · periksa kembali sebelum mengirim`}
      >
        {checkout}
      </Drawer>

      <Drawer
        open={Boolean(selectedItem)}
        onOpenChange={(open) => {
          if (!open) closeConfigurator()
        }}
        title={selectedItem?.name ?? 'Pilih menu'}
        description={selectedItem?.description ?? undefined}
      >
        {selectedItem ? (
          <ItemConfigurator
            key={`${selectedItem.id}:${editingLine?.id ?? 'new'}`}
            item={selectedItem}
            initialLine={editingLine}
            cartQuantity={itemCount - (editingLine?.quantity ?? 0)}
            onSave={saveLine}
          />
        ) : null}
      </Drawer>
    </PublicPage>
  )
}

function TodayOrders({
  orders,
  onOpen,
}: {
  orders: PublicOrder[]
  onOpen: (trackingToken: string) => void
}) {
  return (
    <Card className="mt-4 border-secondary/40 bg-secondary-soft p-4 shadow-none">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] text-secondary-foreground uppercase">
            Di perangkat ini
          </p>
          <h2 className="mt-1 text-[15px] font-bold">Pesanan hari ini</h2>
        </div>
        <ShoppingBag aria-hidden="true" className="size-5 text-secondary" />
      </div>
      <div className="mt-3 space-y-2">
        {orders.map((order) => (
          <button
            key={order.trackingToken}
            type="button"
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-3 text-left"
            onClick={() => onOpen(order.trackingToken)}
          >
            <span className="min-w-0">
              <span className="block text-[12px] font-bold">
                {order.invoiceNumber}
              </span>
              <span className="mt-0.5 block text-[10px] text-muted-foreground">
                {order.tableName} · {order.items.length} item ·{' '}
                {rupiah.format(order.grandTotal)}
              </span>
            </span>
            <span className="shrink-0 text-[11px] font-semibold text-primary">
              Lihat
            </span>
          </button>
        ))}
      </div>
    </Card>
  )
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

function BrandHeader({
  restaurantName,
  table,
  chatOpen = false,
  onToggleChat,
}: {
  restaurantName?: string
  table?: PublicTable
  chatOpen?: boolean
  /** Ada hanya bila chatbot tersedia; di HP diganti tombol mengambang. */
  onToggleChat?: () => void
}) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 lg:px-6">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary text-secondary">
          <Leaf aria-hidden="true" className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold">
            {restaurantName ?? 'Tumbass'}
          </span>
          <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            Powered by Tumbass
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

function MenuCard({
  item,
  inCart,
  onSelect,
}: {
  item: MenuItem
  inCart: number
  onSelect: () => void
}) {
  return (
    <Card className="overflow-hidden shadow-none">
      <ImageWithFallback
        src={item.image?.url}
        alt={item.name}
        wrapperClassName="aspect-[4/3] w-full rounded-none"
      />
      <div className="flex min-h-36 flex-col p-3">
        <h2 className="line-clamp-2 text-[14px] font-bold">{item.name}</h2>
        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted-foreground">
          {item.description || 'Dibuat segar untuk pesanan Anda.'}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span>
            <span className="block text-[13px] font-bold">
              {rupiah.format(item.price)}
            </span>
            {inCart > 0 ? (
              <span className="text-[10px] font-semibold text-success-foreground">
                {inCart} di keranjang
              </span>
            ) : null}
          </span>
          <Button
            size="icon"
            className="size-9"
            disabled={!item.effectiveAvailable}
            aria-label={
              item.effectiveAvailable
                ? `Pilih ${item.name}`
                : `${item.name} sedang habis`
            }
            onClick={onSelect}
          >
            {item.effectiveAvailable ? <Plus /> : <Minus />}
          </Button>
        </div>
        {!item.effectiveAvailable ? (
          <span className="mt-2 rounded-full bg-danger-soft px-2 py-1 text-center text-[10px] font-bold text-danger-foreground">
            Sedang habis
          </span>
        ) : null}
      </div>
    </Card>
  )
}

function ItemConfigurator({
  item,
  initialLine,
  cartQuantity,
  onSave,
}: {
  item: MenuItem
  initialLine: CartLine | null
  cartQuantity: number
  onSave: (line: CartLine) => void
}) {
  const [selected, setSelected] = useState(
    () => new Set(initialLine?.optionChoiceIds ?? []),
  )
  const [note, setNote] = useState(initialLine?.note ?? '')
  const [quantity, setQuantity] = useState(initialLine?.quantity ?? 1)
  const [error, setError] = useState<string | null>(null)
  const choicePrice = item.optionGroups
    .flatMap((group) => group.choices)
    .filter((choice) => selected.has(choice.id))
    .reduce((total, choice) => total + choice.priceDelta, 0)

  function toggle(group: MenuItem['optionGroups'][number], choiceId: string) {
    setSelected((current) => {
      const next = new Set(current)
      const selectedInGroup = group.choices.filter((choice) =>
        next.has(choice.id),
      )
      if (next.has(choiceId)) {
        next.delete(choiceId)
      } else {
        if (group.maxSelections === 1) {
          selectedInGroup.forEach((choice) => next.delete(choice.id))
        } else if (selectedInGroup.length >= group.maxSelections) {
          setError(
            `Maksimal ${group.maxSelections} pilihan untuk ${group.name}.`,
          )
          return current
        }
        next.add(choiceId)
      }
      setError(null)
      return next
    })
  }

  function save() {
    const invalid = item.optionGroups.find((group) => {
      const count = group.choices.filter((choice) =>
        selected.has(choice.id),
      ).length
      return count < group.minSelections || count > group.maxSelections
    })
    if (invalid) {
      setError(
        `${invalid.name} membutuhkan ${invalid.minSelections}–${invalid.maxSelections} pilihan.`,
      )
      return
    }
    const optionChoiceIds = [...selected].sort()
    const trimmedNote = note.trim()
    onSave({
      id: cartLineId(item.id, optionChoiceIds, trimmedNote),
      menuItemId: item.id,
      optionChoiceIds,
      note: trimmedNote,
      quantity,
    })
  }

  return (
    <div>
      <div className="flex items-center gap-3 rounded-xl bg-primary-soft p-4">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-primary">
          <Utensils aria-hidden="true" />
        </span>
        <span>
          <span className="block text-[15px] font-bold">
            {rupiah.format(item.price)}
          </span>
          <span className="text-[11px] text-muted-foreground">Harga dasar</span>
        </span>
      </div>

      {item.optionGroups.map((group) => (
        <fieldset key={group.id} className="mt-5">
          <legend className="text-[14px] font-bold">
            {group.name}
            {group.minSelections > 0 ? (
              <span className="ml-2 rounded-full bg-danger-soft px-2 py-1 text-[9px] font-bold text-danger-foreground uppercase">
                Wajib
              </span>
            ) : null}
          </legend>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Pilih {group.minSelections}–{group.maxSelections}
          </p>
          <div className="mt-3 grid gap-2">
            {group.choices.map((choice) => {
              const checked = selected.has(choice.id)
              return (
                <button
                  key={choice.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl border px-4 text-left ${
                    checked
                      ? 'border-secondary bg-secondary-soft'
                      : 'border-border bg-card'
                  }`}
                  onClick={() => toggle(group, choice.id)}
                >
                  <span
                    className={`flex size-5 items-center justify-center rounded-md border ${
                      checked
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border'
                    }`}
                  >
                    {checked ? (
                      <Check aria-hidden="true" className="size-3.5" />
                    ) : null}
                  </span>
                  <span className="flex-1 text-[13px] font-semibold">
                    {choice.name}
                  </span>
                  {choice.priceDelta !== 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      +{rupiah.format(choice.priceDelta)}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      <TextareaField
        id="item-note"
        className="mt-2"
        label="Catatan untuk dapur"
        maxLength={200}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Contoh: tidak pedas"
      />

      {error ? (
        <Alert className="mt-4" variant="danger">
          <AlertTitle>Pilihan belum lengkap</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-5 flex items-center gap-3">
        <QuantityStepper
          value={quantity}
          min={1}
          max={Math.min(20, Math.max(1, 100 - cartQuantity))}
          onValueChange={setQuantity}
        />
        <Button className="flex-1" onClick={save}>
          {initialLine ? 'Simpan perubahan' : 'Tambah'} ·{' '}
          {rupiah.format((item.price + choicePrice) * quantity)}
        </Button>
      </div>
    </div>
  )
}

interface Totals {
  subtotal: number
  taxRateBps: number
  taxAmount: number
  grandTotal: number
}

function CartCheckout({
  table,
  catalog,
  lines,
  totals,
  customerName,
  customerPhone,
  paymentMethod,
  qrisEnabled,
  error,
  submitting,
  onNameChange,
  onPhoneChange,
  onPaymentMethodChange,
  onQuantityChange,
  onEdit,
  onRemove,
  onSubmit,
}: {
  table: PublicTable
  catalog: PublicCatalog
  lines: CartLine[]
  totals: Totals
  customerName: string
  customerPhone: string
  paymentMethod: 'cash' | 'qris'
  qrisEnabled: boolean
  error: string | null
  submitting: boolean
  onNameChange: (value: string) => void
  onPhoneChange: (value: string) => void
  onPaymentMethodChange: (value: 'cash' | 'qris') => void
  onQuantityChange: (id: string, quantity: number) => void
  onEdit: (line: CartLine) => void
  onRemove: (id: string) => void
  onSubmit: () => void
}) {
  const totalQuantity = lines.reduce((total, line) => total + line.quantity, 0)
  return (
    <Card className="shadow-none">
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span>
            <h2 className="text-[18px] font-bold">Pesanan Anda</h2>
            <p className="text-[11px] text-muted-foreground">{table.name}</p>
          </span>
          <ShoppingBag aria-hidden="true" className="text-primary" />
        </div>

        {lines.length === 0 ? (
          <FeedbackState
            className="mt-4 min-h-40"
            title="Keranjang kosong"
            description="Pilih menu untuk mulai memesan."
          />
        ) : (
          <div className="mt-4 divide-y divide-border">
            {lines.map((line) => {
              const item = findMenuItem(catalog, line.menuItemId)
              if (!item) return null
              const selectedNames = item.optionGroups
                .flatMap((group) => group.choices)
                .filter((choice) => line.optionChoiceIds.includes(choice.id))
                .map((choice) => choice.name)
              return (
                <div key={line.id} className="py-3 first:pt-0">
                  <div className="flex items-start gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold">
                        {item.name}
                      </span>
                      {selectedNames.length > 0 ? (
                        <span className="mt-0.5 block text-[10px] text-muted-foreground">
                          {selectedNames.join(' · ')}
                        </span>
                      ) : null}
                      {line.note ? (
                        <span className="mt-0.5 block text-[10px] italic text-muted-foreground">
                          “{line.note}”
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[12px] font-bold">
                      {rupiah.format(lineTotal(item, line))}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="text-[10px] font-semibold text-primary underline"
                        onClick={() => onEdit(line)}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="text-danger-foreground"
                        aria-label={`Hapus ${item.name}`}
                        onClick={() => onRemove(line.id)}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                    <QuantityStepper
                      value={line.quantity}
                      min={0}
                      max={Math.min(20, 100 - (totalQuantity - line.quantity))}
                      label={item.name}
                      onValueChange={(value) =>
                        onQuantityChange(line.id, value)
                      }
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-4 space-y-2 rounded-2xl bg-muted p-4 text-[12px]">
          <PriceRow label="Subtotal" value={totals.subtotal} />
          <PriceRow
            label={`Pajak ${formatBps(totals.taxRateBps)}`}
            value={totals.taxAmount}
          />
          <div className="border-t border-border pt-2">
            <PriceRow label="Total" value={totals.grandTotal} strong />
          </div>
        </div>

        <div className="mt-5 grid gap-3">
          <InputField
            id="customer-name"
            label="Nama (opsional)"
            maxLength={120}
            value={customerName}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Nama pemesan"
          />
          <InputField
            id="customer-phone"
            label="Nomor telepon"
            inputMode="tel"
            autoComplete="tel"
            required
            value={customerPhone}
            onChange={(event) => onPhoneChange(event.target.value)}
            placeholder="0812 3456 7890"
            helperText="Dipakai staf bila perlu menghubungi Anda."
          />
        </div>

        <fieldset className="mt-5">
          <legend className="text-[13px] font-bold">Metode pembayaran</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <PaymentButton
              selected={paymentMethod === 'cash'}
              icon={<Banknote />}
              label="Tunai"
              description="Bayar ke kasir"
              onClick={() => onPaymentMethodChange('cash')}
            />
            <PaymentButton
              selected={paymentMethod === 'qris'}
              disabled={!qrisEnabled}
              icon={<QrCode />}
              label="QRIS"
              description={
                qrisEnabled ? 'Scan lalu unggah bukti' : 'Belum tersedia'
              }
              onClick={() => onPaymentMethodChange('qris')}
            />
          </div>
        </fieldset>

        <Alert className="mt-4" variant="info">
          <AlertTitle>
            {paymentMethod === 'cash'
              ? 'Bayar ke kasir'
              : 'Lanjutkan pembayaran QRIS'}
          </AlertTitle>
          <AlertDescription>
            {paymentMethod === 'cash'
              ? 'Setelah pesanan dibuat, tunjukkan nomor pesanan kepada kasir.'
              : 'QR restoran dan unggah bukti tersedia setelah pesanan dibuat.'}
          </AlertDescription>
        </Alert>

        {error ? (
          <Alert className="mt-4" variant="danger">
            <AlertTitle>Pesanan belum terkirim</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Button
          className="mt-5 w-full"
          loading={submitting}
          disabled={lines.length === 0}
          onClick={onSubmit}
        >
          Buat pesanan · {rupiah.format(totals.grandTotal)}
        </Button>
      </div>
    </Card>
  )
}

function PaymentButton({
  selected,
  disabled,
  icon,
  label,
  description,
  onClick,
}: {
  selected: boolean
  disabled?: boolean
  icon: ReactNode
  label: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-2xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
        selected
          ? 'border-secondary bg-secondary-soft'
          : 'border-border bg-card'
      }`}
      onClick={onClick}
    >
      <span className="text-primary [&_svg]:size-5">{icon}</span>
      <span className="mt-2 block text-[12px] font-bold">{label}</span>
      <span className="block text-[10px] text-muted-foreground">
        {description}
      </span>
    </button>
  )
}

function PriceRow({
  label,
  value,
  strong = false,
}: {
  label: string
  value: number
  strong?: boolean
}) {
  return (
    <div
      className={`flex justify-between gap-4 ${strong ? 'text-[14px] font-bold' : ''}`}
    >
      <span>{label}</span>
      <span>{rupiah.format(value)}</span>
    </div>
  )
}

function calculateTotals(lines: CartLine[], catalog: PublicCatalog): Totals {
  const subtotal = lines.reduce((total, line) => {
    const item = findMenuItem(catalog, line.menuItemId)
    return total + (item ? lineTotal(item, line) : 0)
  }, 0)
  const taxRateBps = catalog.taxRate.rateBps
  const taxAmount = Math.floor((subtotal * taxRateBps + 5_000) / 10_000)
  return { subtotal, taxRateBps, taxAmount, grandTotal: subtotal + taxAmount }
}

function formatBps(value: number) {
  return `${(value / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`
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
        <Skeleton className="h-32 rounded-(--radius-2xl)" />
        <Skeleton className="mt-4 h-12 rounded-full" />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton
              key={index}
              className="h-64 rounded-(--radius-2xl)"
            />
          ))}
        </div>
      </main>
    </PublicPage>
  )
}
