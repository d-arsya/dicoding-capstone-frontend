import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Leaf, LockKeyhole } from 'lucide-react'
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
import { apiErrorMessage } from '#/lib/api/errors'
import {
  calculateTotals,
  findMenuItem,
  loadCart,
  reconcileCart,
  saveCart,
} from './cart'
import type { CartLine } from './cart'
import { checkoutSchema } from './customer-ordering.schema'
import type { CheckoutValues } from './customer-ordering.schema'
import { CartDrawer } from './components/cart-drawer'
import { CartPanel } from './components/cart-panel'
import { CheckoutForm } from './components/checkout-form'
import { ItemSheet } from './components/item-sheet'
import { MenuList } from './components/menu-list'
import { TodayOrders } from './components/today-orders'

type CustomerMenuPageProps = { tableToken: string }

export function CustomerMenuPage({ tableToken }: CustomerMenuPageProps) {
  const navigate = useNavigate()
  const [lines, setLines] = useState<CartLine[]>(() => loadCart(tableToken))
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [editingLine, setEditingLine] = useState<CartLine | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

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
  const qrisEnabled = catalog.data.paymentMethods.some(
    (method) => method.method === 'qris' && method.enabled,
  )
  const openOrder = (trackingToken: string) =>
    void navigate({
      to: '/orders/$orderToken',
      params: { orderToken: trackingToken },
    })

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
    setSelectedItem(null)
    setEditingLine(null)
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
        })),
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
      <CheckoutForm
        form={checkoutForm}
        qrisEnabled={qrisEnabled}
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
      <BrandHeader
        restaurantName={catalog.data.restaurantName}
        table={table.data}
      />
      <main className="mx-auto grid w-full max-w-6xl gap-5 px-4 pb-28 pt-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-6 lg:pb-8">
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

          <MenuList
            categories={catalog.data.categories}
            lines={lines}
            search={search}
            activeCategory={activeCategory}
            onSearchChange={setSearch}
            onCategoryChange={setActiveCategory}
            onSelect={(item) => {
              setEditingLine(null)
              setSelectedItem(item)
            }}
          />
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-5">{checkout}</div>
        </aside>
      </main>

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        tableName={table.data.name}
        itemCount={itemCount}
        grandTotal={totals.grandTotal}
      >
        {checkout}
      </CartDrawer>

      <ItemSheet
        item={selectedItem}
        editingLine={editingLine}
        cartQuantity={itemCount - (editingLine?.quantity ?? 0)}
        onClose={() => {
          setSelectedItem(null)
          setEditingLine(null)
        }}
        onSave={saveLine}
      />
    </PublicPage>
  )
}

type BrandHeaderProps = {
  restaurantName?: string | undefined
  table?: PublicTable | undefined
}

function BrandHeader({ restaurantName, table }: BrandHeaderProps) {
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
