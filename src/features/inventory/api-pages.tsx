import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, SearchInput, SelectField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { PageHeader } from '#/components/layout/page-header'
import {
  cancelPurchase,
  createIngredient,
  createPurchase,
  getIngredient,
  getMenuRecipe,
  getPurchase,
  inventoryKeys,
  listIngredients,
  listPurchases,
  listStockBatches,
  listStockLedger,
  receivePurchase,
  replaceMenuRecipe,
  updateIngredient,
  updatePurchase,
} from '#/lib/api/inventory'
import type {
  Ingredient,
  IngredientInput,
  PurchaseInput,
} from '#/lib/api/inventory'
import { listMenuItems, masterDataKeys } from '#/lib/api/master-data'
import { apiErrorCode, apiErrorMessage } from '#/lib/api/errors'

const inventoryRoute = getRouteApi('/inventory')
const PAGE_SIZE = 20

const unitLabels = {
  gram: 'gram',
  milliliter: 'ml',
  piece: 'buah',
} as const

const stockLabels = {
  in_stock: 'Tersedia',
  low_stock: 'Menipis',
  out_of_stock: 'Habis',
} as const

const purchaseLabels = {
  draft: 'Draf',
  received: 'Diterima',
  cancelled: 'Dibatalkan',
} as const

function useInventorySession() {
  const { session } = inventoryRoute.useRouteContext()
  return {
    tenantId: session.user.tenantId,
    isAdmin: session.user.role === 'admin',
  }
}

function money(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function date(value: string | null) {
  if (!value) return 'Tanpa kedaluwarsa'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function dateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function LoadingCards() {
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Memuat data"
    >
      {[0, 1, 2].map((item) => (
        <div key={item} className="h-32 animate-pulse rounded-3xl bg-muted" />
      ))}
    </div>
  )
}

function QueryError({ retry }: { retry: () => void }) {
  return (
    <FeedbackState
      variant="error"
      title="Data belum dapat dimuat"
      description="Periksa koneksi lalu coba lagi."
      action={
        <Button onClick={retry}>
          <RefreshCw /> Coba lagi
        </Button>
      }
    />
  )
}

function Empty({ title, description }: { title: string; description: string }) {
  return <FeedbackState title={title} description={description} />
}

function Pager({
  page,
  total,
  onChange,
}: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  const last = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (last === 1) return null
  return (
    <div className="mt-5 flex items-center justify-between text-sm">
      <span className="text-muted-foreground">
        Halaman {page} dari {last}
      </span>
      <div className="flex gap-2">
        <Button
          size="icon"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft />
        </Button>
        <Button
          size="icon"
          variant="outline"
          disabled={page >= last}
          onClick={() => onChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="text-xs font-semibold text-muted-foreground">
      {children}
    </span>
  )
}

export function WarehousePage() {
  const { tenantId, isAdmin } = useInventorySession()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [unit, setUnit] = useState('')
  const [status, setStatus] = useState('')
  const [active, setActive] = useState('')
  const [editing, setEditing] = useState<Ingredient | 'new' | null>(null)
  const input = {
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    baseUnit: unit ? (unit as 'gram' | 'milliliter' | 'piece') : undefined,
    stockStatus: status
      ? (status as 'out_of_stock' | 'low_stock' | 'in_stock')
      : undefined,
    isActive: active ? (active as 'true' | 'false') : undefined,
  }
  const query = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, input),
    queryFn: () => listIngredients(input),
  })
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: [...inventoryKeys.all(tenantId), 'ingredients'],
    })

  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Gudang' }]}
        title="Stok bahan"
        subtitle="Stok valid, kedaluwarsa, dan batas minimum berasal dari backend."
        actions={
          isAdmin ? (
            <Button onClick={() => setEditing('new')}>
              <Plus /> Tambah bahan
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <SearchInput
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Cari bahan"
          />
          <SelectField
            aria-label="Filter unit"
            value={unit}
            onChange={(event) => {
              setUnit(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Semua unit</option>
            <option value="gram">Gram</option>
            <option value="milliliter">Mililiter</option>
            <option value="piece">Buah</option>
          </SelectField>
          <SelectField
            aria-label="Filter stok"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Semua status stok</option>
            <option value="in_stock">Tersedia</option>
            <option value="low_stock">Menipis</option>
            <option value="out_of_stock">Habis</option>
          </SelectField>
          <SelectField
            aria-label="Filter aktif"
            value={active}
            onChange={(event) => {
              setActive(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Semua bahan</option>
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </SelectField>
        </CardContent>
      </Card>
      {query.isPending ? (
        <LoadingCards />
      ) : query.isError ? (
        <QueryError retry={() => void query.refetch()} />
      ) : query.data.items.length === 0 ? (
        <Empty
          title="Bahan tidak ditemukan"
          description="Ubah filter atau tambahkan bahan baru."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {query.data.items.map((ingredient) => (
            <Card key={ingredient.id}>
              <CardHeader className="flex-row items-start justify-between">
                <div>
                  <CardTitle>{ingredient.name}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ingredient.isActive ? 'Aktif' : 'Nonaktif'} ·{' '}
                    {unitLabels[ingredient.baseUnit]}
                  </p>
                </div>
                <Badge
                  variant={
                    ingredient.stock.stockStatus === 'in_stock'
                      ? 'success'
                      : ingredient.stock.stockStatus === 'low_stock'
                        ? 'warning'
                        : 'danger'
                  }
                >
                  {stockLabels[ingredient.stock.stockStatus]}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Stok valid</FieldLabel>
                    <p className="mt-1 font-bold">
                      {ingredient.stock.validQuantity.toLocaleString('id-ID')}{' '}
                      {unitLabels[ingredient.baseUnit]}
                    </p>
                  </div>
                  <div>
                    <FieldLabel>Stok kedaluwarsa</FieldLabel>
                    <p className="mt-1 font-bold">
                      {ingredient.stock.expiredQuantity.toLocaleString('id-ID')}{' '}
                      {unitLabels[ingredient.baseUnit]}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Batas minimum{' '}
                  {ingredient.lowStockThreshold.toLocaleString('id-ID')}{' '}
                  {unitLabels[ingredient.baseUnit]}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <Link
                        to="/inventory/warehouse/$ingredientId"
                        params={{ ingredientId: ingredient.id }}
                      />
                    }
                  >
                    Detail
                  </Button>
                  {isAdmin ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(ingredient)}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {query.data ? (
        <Pager page={page} total={query.data.meta.total} onChange={setPage} />
      ) : null}
      {editing ? (
        <IngredientDialog
          ingredient={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await invalidate()
            setEditing(null)
          }}
        />
      ) : null}
    </section>
  )
}

function IngredientDialog({
  ingredient,
  onClose,
  onSaved,
}: {
  ingredient: Ingredient | null
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [name, setName] = useState(ingredient?.name ?? '')
  const [baseUnit, setBaseUnit] = useState<IngredientInput['baseUnit']>(
    ingredient?.baseUnit ?? 'gram',
  )
  const [threshold, setThreshold] = useState(
    String(ingredient?.lowStockThreshold ?? 0),
  )
  const [requiresExpiry, setRequiresExpiry] = useState(
    ingredient?.requiresExpiry ?? false,
  )
  const [isActive, setIsActive] = useState(ingredient?.isActive ?? true)
  const mutation = useMutation({
    mutationFn: () =>
      ingredient
        ? updateIngredient(ingredient.id, {
            name: name.trim(),
            lowStockThreshold: Number(threshold),
            requiresExpiry,
            isActive,
          })
        : createIngredient({
            name: name.trim(),
            baseUnit,
            lowStockThreshold: Number(threshold),
            requiresExpiry,
          }),
    onSuccess: async () => {
      await onSaved()
      toast.success(ingredient ? 'Bahan diperbarui.' : 'Bahan ditambahkan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Bahan gagal disimpan.')),
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutation.mutate()
  }
  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={ingredient ? 'Edit bahan' : 'Tambah bahan'}
      description="Jumlah menggunakan unit dasar backend."
    >
      <form onSubmit={submit} className="space-y-4">
        <InputField
          label="Nama bahan"
          required
          maxLength={160}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <SelectField
          label="Unit dasar"
          disabled={Boolean(ingredient)}
          value={baseUnit}
          onChange={(event) =>
            setBaseUnit(event.target.value as IngredientInput['baseUnit'])
          }
        >
          <option value="gram">Gram</option>
          <option value="milliliter">Mililiter</option>
          <option value="piece">Buah</option>
        </SelectField>
        <InputField
          label="Batas minimum"
          type="number"
          min="0"
          step="1"
          required
          value={threshold}
          onChange={(event) => setThreshold(event.target.value)}
        />
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={requiresExpiry}
            onChange={(event) => setRequiresExpiry(event.target.checked)}
          />{' '}
          Wajib tanggal kedaluwarsa
        </label>
        {ingredient ? (
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />{' '}
            Bahan aktif
          </label>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function IngredientDetailPage({
  ingredientId,
}: {
  ingredientId: string
}) {
  const { tenantId } = useInventorySession()
  const ingredient = useQuery({
    queryKey: inventoryKeys.ingredient(tenantId, ingredientId),
    queryFn: () => getIngredient(ingredientId),
  })
  const batchesInput = { page: 1, limit: 100, ingredientId }
  const ledgerInput = { page: 1, limit: 100, ingredientId }
  const batches = useQuery({
    queryKey: inventoryKeys.batches(tenantId, batchesInput),
    queryFn: () => listStockBatches(batchesInput),
  })
  const ledger = useQuery({
    queryKey: inventoryKeys.ledger(tenantId, ledgerInput),
    queryFn: () => listStockLedger(ledgerInput),
  })
  if (ingredient.isPending || batches.isPending || ledger.isPending)
    return <LoadingCards />
  if (ingredient.isError || batches.isError || ledger.isError)
    return (
      <QueryError
        retry={() => {
          void ingredient.refetch()
          void batches.refetch()
          void ledger.refetch()
        }}
      />
    )
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Gudang', to: '/inventory/warehouse' },
          { label: ingredient.data.name },
        ]}
        title={ingredient.data.name}
        subtitle={`Unit dasar ${unitLabels[ingredient.data.baseUnit]} · ${stockLabels[ingredient.data.stock.stockStatus]}`}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Batch FEFO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {batches.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada batch.</p>
            ) : (
              batches.data.items.map((batch) => (
                <div
                  key={batch.id}
                  className="rounded-2xl border border-border p-4 text-sm"
                >
                  <div className="flex justify-between gap-3">
                    <strong>
                      {batch.remainingQuantity.toLocaleString('id-ID')}{' '}
                      {unitLabels[ingredient.data.baseUnit]}
                    </strong>
                    <Badge>{batch.status}</Badge>
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    Kedaluwarsa: {date(batch.expiresOn)}
                  </p>
                  <p className="text-muted-foreground">
                    Diterima: {dateTime(batch.receivedAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ledger stok</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ledger.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada pergerakan stok.
              </p>
            ) : (
              ledger.data.items.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-border p-4 text-sm"
                >
                  <div className="flex justify-between gap-3">
                    <strong>{entry.movementType}</strong>
                    <span
                      className={
                        entry.quantityDelta >= 0
                          ? 'text-success'
                          : 'text-destructive'
                      }
                    >
                      {entry.quantityDelta > 0 ? '+' : ''}
                      {entry.quantityDelta.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    {entry.sourceType} · {dateTime(entry.effectiveAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

export function PurchasesPage() {
  const { tenantId, isAdmin } = useInventorySession()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const input = {
    page,
    limit: PAGE_SIZE,
    status: status ? (status as 'draft' | 'received' | 'cancelled') : undefined,
    purchasedFrom: from || undefined,
    purchasedTo: to || undefined,
  }
  const query = useQuery({
    queryKey: inventoryKeys.purchases(tenantId, input),
    queryFn: () => listPurchases(input),
  })
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Pembelian' }]}
        title="Pembelian bahan"
        subtitle="Draf dapat diubah, dibatalkan, atau diterima oleh Admin."
        actions={
          isAdmin ? (
            <Button
              nativeButton={false}
              render={<Link to="/inventory/purchases/new" />}
            >
              <Plus /> Pembelian baru
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <SelectField
            aria-label="Filter status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Semua status</option>
            <option value="draft">Draf</option>
            <option value="received">Diterima</option>
            <option value="cancelled">Dibatalkan</option>
          </SelectField>
          <InputField
            aria-label="Tanggal mulai"
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value)
              setPage(1)
            }}
          />
          <InputField
            aria-label="Tanggal akhir"
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value)
              setPage(1)
            }}
          />
        </CardContent>
      </Card>
      {query.isPending ? (
        <LoadingCards />
      ) : query.isError ? (
        <QueryError retry={() => void query.refetch()} />
      ) : query.data.items.length === 0 ? (
        <Empty
          title="Belum ada pembelian"
          description="Pembelian yang sesuai filter akan tampil di sini."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {query.data.items.map((purchase) => (
            <Card key={purchase.id}>
              <CardHeader className="flex-row items-start justify-between">
                <div>
                  <CardTitle>
                    {purchase.referenceNumber || 'Tanpa nomor referensi'}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {purchase.supplierName || 'Tanpa pemasok'}
                  </p>
                </div>
                <Badge
                  variant={
                    purchase.status === 'received'
                      ? 'success'
                      : purchase.status === 'cancelled'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {purchaseLabels[purchase.status]}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm">
                  {date(purchase.purchasedOn)} · {purchase.items.length} bahan
                </p>
                <p className="text-lg font-bold">{money(purchase.totalCost)}</p>
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      to="/inventory/purchases/$purchaseId"
                      params={{ purchaseId: purchase.id }}
                    />
                  }
                >
                  Lihat detail
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {query.data ? (
        <Pager page={page} total={query.data.meta.total} onChange={setPage} />
      ) : null}
    </section>
  )
}

interface PurchaseLine {
  ingredientId: string
  quantity: string
  totalCost: string
  expiresOn: string
}

const emptyLine = (): PurchaseLine => ({
  ingredientId: '',
  quantity: '1',
  totalCost: '0',
  expiresOn: '',
})

function PurchaseEditor({
  purchase,
  onSaved,
}: {
  purchase?: Awaited<ReturnType<typeof getPurchase>>
  onSaved?: (id: string) => void
}) {
  const { tenantId } = useInventorySession()
  const navigate = useNavigate()
  const [purchasedOn, setPurchasedOn] = useState(
    purchase?.purchasedOn.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
  )
  const [supplierName, setSupplierName] = useState(purchase?.supplierName ?? '')
  const [referenceNumber, setReferenceNumber] = useState(
    purchase?.referenceNumber ?? '',
  )
  const [note, setNote] = useState(purchase?.note ?? '')
  const [lines, setLines] = useState<PurchaseLine[]>(
    purchase?.items.map((item) => ({
      ingredientId: item.ingredientId,
      quantity: String(item.quantity),
      totalCost: String(item.totalCost),
      expiresOn: item.expiresOn ?? '',
    })) ?? [emptyLine()],
  )
  const ingredients = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, {
      page: 1,
      limit: 100,
      isActive: 'true',
    }),
    queryFn: () => listIngredients({ page: 1, limit: 100, isActive: 'true' }),
  })
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => {
      const input: PurchaseInput = {
        purchasedOn,
        supplierName: supplierName.trim() || null,
        referenceNumber: referenceNumber.trim() || null,
        note: note.trim() || null,
        items: lines.map((line) => ({
          ingredientId: line.ingredientId,
          quantity: Number(line.quantity),
          totalCost: Number(line.totalCost),
          ...(line.expiresOn ? { expiresOn: line.expiresOn } : {}),
        })),
      }
      return purchase
        ? updatePurchase(purchase.id, input)
        : createPurchase(input)
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({
        queryKey: [...inventoryKeys.all(tenantId), 'purchases'],
      })
      toast.success(
        purchase ? 'Pembelian diperbarui.' : 'Pembelian disimpan sebagai draf.',
      )
      if (onSaved) onSaved(saved.id)
      else
        void navigate({
          to: '/inventory/purchases/$purchaseId',
          params: { purchaseId: saved.id },
        })
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Pembelian gagal disimpan.')),
  })
  const updateLine = (index: number, patch: Partial<PurchaseLine>) =>
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line,
      ),
    )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const invalidExpiry = lines.some(
      (line) =>
        ingredients.data?.items.find((item) => item.id === line.ingredientId)
          ?.requiresExpiry && !line.expiresOn,
    )
    if (invalidExpiry) {
      toast.error('Tanggal kedaluwarsa wajib diisi untuk bahan yang dipilih.')
      return
    }
    mutation.mutate()
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Tanggal pembelian"
            type="date"
            required
            value={purchasedOn}
            onChange={(event) => setPurchasedOn(event.target.value)}
          />
          <InputField
            label="Pemasok (opsional)"
            maxLength={160}
            value={supplierName}
            onChange={(event) => setSupplierName(event.target.value)}
          />
          <InputField
            label="Nomor referensi (opsional)"
            maxLength={120}
            value={referenceNumber}
            onChange={(event) => setReferenceNumber(event.target.value)}
          />
          <InputField
            label="Catatan (opsional)"
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Daftar bahan</CardTitle>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setLines((current) => [...current, emptyLine()])}
          >
            <Plus /> Tambah baris
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {lines.map((line, index) => {
            const selected = ingredients.data?.items.find(
              (item) => item.id === line.ingredientId,
            )
            return (
              <div
                key={index}
                className="grid gap-3 rounded-2xl border border-border p-4 md:grid-cols-4"
              >
                <SelectField
                  label="Bahan"
                  required
                  value={line.ingredientId}
                  onChange={(event) =>
                    updateLine(index, {
                      ingredientId: event.target.value,
                      expiresOn: '',
                    })
                  }
                >
                  <option value="">Pilih bahan</option>
                  {ingredients.data?.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({unitLabels[item.baseUnit]})
                    </option>
                  ))}
                </SelectField>
                <InputField
                  label={`Jumlah${selected ? ` (${unitLabels[selected.baseUnit]})` : ''}`}
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={line.quantity}
                  onChange={(event) =>
                    updateLine(index, { quantity: event.target.value })
                  }
                />
                <InputField
                  label="Total biaya (Rupiah)"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={line.totalCost}
                  onChange={(event) =>
                    updateLine(index, { totalCost: event.target.value })
                  }
                />
                <div className="flex items-end gap-2">
                  <InputField
                    label={
                      selected?.requiresExpiry
                        ? 'Kedaluwarsa (wajib)'
                        : 'Kedaluwarsa'
                    }
                    type="date"
                    required={selected?.requiresExpiry}
                    value={line.expiresOn}
                    onChange={(event) =>
                      updateLine(index, { expiresOn: event.target.value })
                    }
                  />
                  {lines.length > 1 ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Hapus baris"
                      onClick={() =>
                        setLines((current) =>
                          current.filter((_, lineIndex) => lineIndex !== index),
                        )
                      }
                    >
                      ×
                    </Button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" loading={mutation.isPending}>
          Simpan draf
        </Button>
      </div>
    </form>
  )
}

export function PurchaseFormPage() {
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Pembelian', to: '/inventory/purchases' },
          { label: 'Baru' },
        ]}
        title="Pembelian baru"
        subtitle="Masukkan jumlah dalam unit dasar dan biaya sebagai Rupiah bulat."
      />
      <PurchaseEditor />
    </section>
  )
}

export function PurchaseDetailPage({
  purchaseId,
}: {
  purchaseId: string
  saved?: true | undefined
}) {
  const { tenantId, isAdmin } = useInventorySession()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [receivedAt] = useState(() => new Date().toISOString())
  const purchase = useQuery({
    queryKey: inventoryKeys.purchase(tenantId, purchaseId),
    queryFn: () => getPurchase(purchaseId),
  })
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.purchase(tenantId, purchaseId),
      }),
      queryClient.invalidateQueries({
        queryKey: [...inventoryKeys.all(tenantId), 'purchases'],
      }),
    ])
  }
  const cancel = useMutation({
    mutationFn: () => cancelPurchase(purchaseId),
    onSuccess: async () => {
      await invalidate()
      toast.success('Pembelian dibatalkan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Pembelian gagal dibatalkan.')),
  })
  const receive = useMutation({
    mutationFn: () => receivePurchase(purchaseId, receivedAt),
    onSuccess: async () => {
      await Promise.all([
        invalidate(),
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: ['tenant', tenantId, 'master-data', 'menus'],
        }),
      ])
      toast.success('Pembelian diterima dan stok diperbarui.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Pembelian gagal diterima.')),
  })
  if (purchase.isPending) return <LoadingCards />
  if (purchase.isError)
    return <QueryError retry={() => void purchase.refetch()} />
  if (editing)
    return (
      <section className="space-y-5">
        <PageHeader
          crumbs={[
            { label: 'Pembelian', to: '/inventory/purchases' },
            { label: 'Edit draf' },
          ]}
          title="Edit pembelian"
          actions={
            <Button variant="outline" onClick={() => setEditing(false)}>
              Batal edit
            </Button>
          }
        />
        <PurchaseEditor
          purchase={purchase.data}
          onSaved={() => {
            setEditing(false)
            void invalidate()
          }}
        />
      </section>
    )
  const data = purchase.data
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Pembelian', to: '/inventory/purchases' },
          { label: data.referenceNumber || data.id.slice(0, 8) },
        ]}
        title={data.referenceNumber || 'Detail pembelian'}
        titleAdornment={
          <Badge
            variant={
              data.status === 'received'
                ? 'success'
                : data.status === 'cancelled'
                  ? 'danger'
                  : 'warning'
            }
          >
            {purchaseLabels[data.status]}
          </Badge>
        }
        subtitle={`${data.supplierName || 'Tanpa pemasok'} · ${date(data.purchasedOn)}`}
        actions={
          isAdmin && data.status === 'draft' ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button
                variant="destructive"
                loading={cancel.isPending}
                onClick={() => cancel.mutate()}
              >
                Batalkan
              </Button>
              <Button
                loading={receive.isPending}
                onClick={() => receive.mutate()}
              >
                Terima stok
              </Button>
            </>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="space-y-3">
          {data.items.map((item) => (
            <div
              key={item.id}
              className="grid gap-2 rounded-2xl border border-border p-4 text-sm sm:grid-cols-[1fr_auto_auto]"
            >
              <div>
                <strong>{item.ingredientName}</strong>
                <p className="text-muted-foreground">
                  Kedaluwarsa: {date(item.expiresOn)}
                </p>
              </div>
              <span>
                {item.quantity.toLocaleString('id-ID')} {item.baseUnit}
              </span>
              <strong>{money(item.totalCost)}</strong>
            </div>
          ))}
          <div className="flex justify-between border-t border-border pt-4 text-lg font-bold">
            <span>Total</span>
            <span>{money(data.totalCost)}</span>
          </div>
          {data.note ? (
            <p className="text-sm text-muted-foreground">
              Catatan: {data.note}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  )
}

export function ExpiryPage() {
  const { tenantId } = useInventorySession()
  const expiredInput = { page: 1, limit: 100, status: 'expired' as const }
  const upcomingInput = {
    page: 1,
    limit: 100,
    status: 'available' as const,
    expiringWithinDays: 30,
  }
  const expired = useQuery({
    queryKey: inventoryKeys.batches(tenantId, expiredInput),
    queryFn: () => listStockBatches(expiredInput),
  })
  const upcoming = useQuery({
    queryKey: inventoryKeys.batches(tenantId, upcomingInput),
    queryFn: () => listStockBatches(upcomingInput),
  })
  const ingredients = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, { page: 1, limit: 100 }),
    queryFn: () => listIngredients({ page: 1, limit: 100 }),
  })
  const ingredientNames = useMemo(
    () =>
      new Map(
        ingredients.data?.items.map((item) => [item.id, item.name]) ?? [],
      ),
    [ingredients.data],
  )
  if (expired.isPending || upcoming.isPending || ingredients.isPending)
    return <LoadingCards />
  if (expired.isError || upcoming.isError || ingredients.isError)
    return (
      <QueryError
        retry={() => {
          void expired.refetch()
          void upcoming.refetch()
          void ingredients.refetch()
        }}
      />
    )
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Kedaluwarsa' }]}
        title="Kedaluwarsa"
        subtitle="Batch ini hanya dapat dilihat; backend belum menyediakan aksi discard."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <BatchList
          title="Sudah kedaluwarsa"
          items={expired.data.items}
          ingredientNames={ingredientNames}
        />
        <BatchList
          title="Akan kedaluwarsa (30 hari)"
          items={upcoming.data.items}
          ingredientNames={ingredientNames}
        />
      </div>
    </section>
  )
}

function BatchList({
  title,
  items,
  ingredientNames,
}: {
  title: string
  items: Awaited<ReturnType<typeof listStockBatches>>['items']
  ingredientNames: Map<string, string>
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada batch.</p>
        ) : (
          items.map((batch) => (
            <div
              key={batch.id}
              className="rounded-2xl border border-border p-4 text-sm"
            >
              <div className="flex justify-between gap-3">
                <strong>
                  {ingredientNames.get(batch.ingredientId) ?? 'Bahan'}
                </strong>
                <span>{batch.remainingQuantity.toLocaleString('id-ID')}</span>
              </div>
              <p className="mt-2 text-muted-foreground">
                Kedaluwarsa: {date(batch.expiresOn)}
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

export function RestockPage() {
  const { tenantId } = useInventorySession()
  const lowInput = {
    page: 1,
    limit: 100,
    stockStatus: 'low_stock' as const,
    isActive: 'true' as const,
  }
  const outInput = {
    page: 1,
    limit: 100,
    stockStatus: 'out_of_stock' as const,
    isActive: 'true' as const,
  }
  const low = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, lowInput),
    queryFn: () => listIngredients(lowInput),
  })
  const out = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, outInput),
    queryFn: () => listIngredients(outInput),
  })
  if (low.isPending || out.isPending) return <LoadingCards />
  if (low.isError || out.isError)
    return (
      <QueryError
        retry={() => {
          void low.refetch()
          void out.refetch()
        }}
      />
    )
  const items = [...out.data.items, ...low.data.items]
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Restock' }]}
        title="Kebutuhan restock"
        subtitle="Daftar berdasarkan status stok backend, tanpa forecast atau rekomendasi jumlah."
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/inventory/restock/drafts" />}
          >
            Draf restock
          </Button>
        }
      />
      {items.length === 0 ? (
        <Empty
          title="Stok masih aman"
          description="Tidak ada bahan aktif yang menipis atau habis."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ingredient) => (
            <Card key={ingredient.id}>
              <CardHeader className="flex-row justify-between">
                <CardTitle>{ingredient.name}</CardTitle>
                <Badge
                  variant={
                    ingredient.stock.stockStatus === 'out_of_stock'
                      ? 'danger'
                      : 'warning'
                  }
                >
                  {stockLabels[ingredient.stock.stockStatus]}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold">
                  {ingredient.stock.validQuantity.toLocaleString('id-ID')}{' '}
                  {unitLabels[ingredient.baseUnit]}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Batas minimum{' '}
                  {ingredient.lowStockThreshold.toLocaleString('id-ID')}{' '}
                  {unitLabels[ingredient.baseUnit]}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

export function UnavailablePage({
  title,
  detail,
}: {
  title: string
  detail?: string
}) {
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: title }]}
        title={title}
      />
      <FeedbackState
        title="Belum tersedia"
        description={
          detail ??
          'Backend saat ini belum menyediakan capability untuk fitur ini.'
        }
      />
    </section>
  )
}

export function RecipesPage() {
  const { tenantId, isAdmin } = useInventorySession()
  const menusInput = { page: 1, limit: 100 }
  const menus = useQuery({
    queryKey: masterDataKeys.menus(tenantId, menusInput),
    queryFn: () => listMenuItems(menusInput),
    enabled: isAdmin,
  })
  if (!isAdmin)
    return (
      <UnavailablePage
        title="Resep"
        detail="Resep hanya dapat diakses oleh Admin."
      />
    )
  if (menus.isPending) return <LoadingCards />
  if (menus.isError) return <QueryError retry={() => void menus.refetch()} />
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Resep' }]}
        title="Resep dan BOM"
        subtitle="Komponen disimpan sebagai jumlah integer dalam unit dasar bahan."
      />
      {menus.data.items.length === 0 ? (
        <Empty
          title="Belum ada menu"
          description="Tambahkan menu melalui Pengaturan terlebih dahulu."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {menus.data.items.map((menu) => (
            <Card key={menu.id}>
              <CardHeader className="flex-row items-start justify-between">
                <CardTitle>{menu.name}</CardTitle>
                <Badge
                  variant={
                    menu.inventoryTracked
                      ? menu.inventoryAvailable
                        ? 'success'
                        : 'danger'
                      : 'neutral'
                  }
                >
                  {menu.inventoryTracked
                    ? menu.inventoryAvailable
                      ? 'Stok cukup'
                      : 'Stok kurang'
                    : 'Tanpa BOM'}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-sm text-muted-foreground">
                  {menu.optionGroups.reduce(
                    (total, group) => total + group.choices.length,
                    0,
                  )}{' '}
                  pilihan opsi
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      to="/inventory/recipes/$recipeId"
                      params={{ recipeId: menu.id }}
                    />
                  }
                >
                  Edit resep
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

interface RecipeLine {
  ingredientId: string
  quantity: string
}
interface AdjustmentLine {
  optionChoiceId: string
  ingredientId: string
  quantityDelta: string
}

export function RecipeEditorPage({ recipeId }: { recipeId: string }) {
  const { tenantId, isAdmin } = useInventorySession()
  const queryClient = useQueryClient()
  const recipe = useQuery({
    queryKey: inventoryKeys.recipe(tenantId, recipeId),
    queryFn: () => getMenuRecipe(recipeId),
    enabled: isAdmin,
  })
  const ingredients = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, {
      page: 1,
      limit: 100,
      isActive: 'true',
    }),
    queryFn: () => listIngredients({ page: 1, limit: 100, isActive: 'true' }),
    enabled: isAdmin,
  })
  const menusInput = { page: 1, limit: 100 }
  const menus = useQuery({
    queryKey: masterDataKeys.menus(tenantId, menusInput),
    queryFn: () => listMenuItems(menusInput),
    enabled: isAdmin,
  })
  if (!isAdmin)
    return (
      <UnavailablePage
        title="Resep"
        detail="Resep hanya dapat diakses oleh Admin."
      />
    )
  if (recipe.isPending || ingredients.isPending || menus.isPending)
    return <LoadingCards />
  if (recipe.isError || ingredients.isError || menus.isError)
    return (
      <QueryError
        retry={() => {
          void recipe.refetch()
          void ingredients.refetch()
          void menus.refetch()
        }}
      />
    )
  const menu = menus.data.items.find((item) => item.id === recipeId)
  if (!menu)
    return (
      <Empty
        title="Menu tidak ditemukan"
        description="Menu mungkin sudah dihapus atau tidak aktif."
      />
    )
  return (
    <RecipeForm
      key={recipe.data.revision}
      menu={menu}
      recipe={recipe.data}
      ingredients={ingredients.data.items}
      onConflict={() => void recipe.refetch()}
      onSaved={async () => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: inventoryKeys.recipe(tenantId, recipeId),
          }),
          queryClient.invalidateQueries({
            queryKey: [...masterDataKeys.all(tenantId), 'menus'],
          }),
        ])
      }}
    />
  )
}

function RecipeForm({
  menu,
  recipe,
  ingredients,
  onConflict,
  onSaved,
}: {
  menu: Awaited<ReturnType<typeof listMenuItems>>['items'][number]
  recipe: Awaited<ReturnType<typeof getMenuRecipe>>
  ingredients: Ingredient[]
  onConflict: () => void
  onSaved: () => Promise<void>
}) {
  const [lines, setLines] = useState<RecipeLine[]>(
    recipe.components.map((item) => ({
      ingredientId: item.ingredientId,
      quantity: String(item.quantity),
    })),
  )
  const [adjustments, setAdjustments] = useState<AdjustmentLine[]>(
    recipe.optionAdjustments.map((item) => ({
      optionChoiceId: item.optionChoiceId,
      ingredientId: item.ingredientId,
      quantityDelta: String(item.quantityDelta),
    })),
  )
  const choices = menu.optionGroups.flatMap((group) =>
    group.choices.map((choice) => ({
      ...choice,
      label: `${group.name} — ${choice.name}`,
    })),
  )
  const mutation = useMutation({
    mutationFn: () =>
      replaceMenuRecipe(menu.id, {
        expectedRevision: recipe.revision,
        components: lines
          .filter((line) => line.ingredientId)
          .map((line) => ({
            ingredientId: line.ingredientId,
            quantity: Number(line.quantity),
          })),
        optionAdjustments:
          lines.length === 0
            ? []
            : Object.values(
                adjustments
                  .filter(
                    (line) =>
                      line.optionChoiceId &&
                      line.ingredientId &&
                      Number(line.quantityDelta) !== 0,
                  )
                  .reduce<
                    Record<
                      string,
                      {
                        optionChoiceId: string
                        components: {
                          ingredientId: string
                          quantityDelta: number
                        }[]
                      }
                    >
                  >((groups, line) => {
                    const group = groups[line.optionChoiceId] ?? {
                      optionChoiceId: line.optionChoiceId,
                      components: [],
                    }
                    group.components.push({
                      ingredientId: line.ingredientId,
                      quantityDelta: Number(line.quantityDelta),
                    })
                    groups[line.optionChoiceId] = group
                    return groups
                  }, {}),
              ),
      }),
    onSuccess: async () => {
      await onSaved()
      toast.success(lines.length === 0 ? 'BOM dihapus.' : 'Resep disimpan.')
    },
    onError: (error) => {
      if (apiErrorCode(error) === 'BOM_REVISION_CONFLICT') onConflict()
      toast.error(apiErrorMessage(error, 'Resep gagal disimpan.'))
    },
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (
      lines.length === 0 &&
      recipe.inventoryTracked &&
      !window.confirm('Hapus BOM menu ini?')
    )
      return
    mutation.mutate()
  }
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Resep', to: '/inventory/recipes' },
          { label: menu.name },
        ]}
        title={menu.name}
        subtitle={`Revisi ${recipe.revision}`}
      />
      <form onSubmit={submit} className="space-y-5">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Komponen dasar</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setLines((current) => [
                  ...current,
                  { ingredientId: '', quantity: '1' },
                ])
              }
            >
              <Plus /> Tambah
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Tidak ada komponen. Menyimpan kondisi ini akan menghapus BOM.
              </p>
            ) : (
              lines.map((line, index) => (
                <div
                  key={index}
                  className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <SelectField
                    aria-label="Bahan resep"
                    required
                    value={line.ingredientId}
                    onChange={(event) =>
                      setLines((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, ingredientId: event.target.value }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="">Pilih bahan</option>
                    {ingredients.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({unitLabels[item.baseUnit]})
                      </option>
                    ))}
                  </SelectField>
                  <InputField
                    aria-label="Jumlah bahan"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={line.quantity}
                    onChange={(event) =>
                      setLines((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, quantity: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus komponen"
                    onClick={() =>
                      setLines((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    ×
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Penyesuaian opsi</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setAdjustments((current) => [
                  ...current,
                  { optionChoiceId: '', ingredientId: '', quantityDelta: '1' },
                ])
              }
            >
              <Plus /> Tambah
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {adjustments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Tidak ada penyesuaian opsi.
              </p>
            ) : (
              adjustments.map((line, index) => (
                <div
                  key={index}
                  className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                >
                  <SelectField
                    aria-label="Pilihan opsi"
                    required
                    value={line.optionChoiceId}
                    onChange={(event) =>
                      setAdjustments((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, optionChoiceId: event.target.value }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="">Pilih opsi</option>
                    {choices.map((choice) => (
                      <option key={choice.id} value={choice.id}>
                        {choice.label}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    aria-label="Bahan penyesuaian"
                    required
                    value={line.ingredientId}
                    onChange={(event) =>
                      setAdjustments((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, ingredientId: event.target.value }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="">Pilih bahan</option>
                    {ingredients.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </SelectField>
                  <InputField
                    aria-label="Perubahan jumlah"
                    type="number"
                    step="1"
                    required
                    value={line.quantityDelta}
                    onChange={(event) =>
                      setAdjustments((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, quantityDelta: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus penyesuaian"
                    onClick={() =>
                      setAdjustments((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    ×
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <div className="flex justify-end">
          <Button type="submit" loading={mutation.isPending}>
            Simpan resep
          </Button>
        </div>
      </form>
    </section>
  )
}
