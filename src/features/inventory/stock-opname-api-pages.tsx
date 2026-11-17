import { useEffect, useState } from 'react'
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ClipboardCheck, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, SelectField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import {
  cancelStockOpname,
  countStockOpnameLine,
  createStockOpname,
  getStockOpname,
  inventoryApiError,
  inventoryApiErrorCode,
  inventoryKeys,
  listIngredients,
  listStockOpnames,
  postStockOpname,
  updateStockOpnameLine,
} from '#/lib/api/inventory'
import type {
  StockOpname,
  StockOpnameLine,
  StockOpnameLossReason,
  StockOpnameScope,
  StockOpnameStatus,
} from '#/lib/api/inventory'

const inventoryRoute = getRouteApi('/inventory')
const PAGE_SIZE = 20

const statusLabels: Record<StockOpnameStatus, string> = {
  counting: 'Sedang dihitung',
  posted: 'Diposting',
  cancelled: 'Dibatalkan',
}

const unitLabels = {
  gram: 'gram',
  milliliter: 'ml',
  piece: 'buah',
} as const

const reasonLabels: Record<StockOpnameLossReason, string> = {
  damaged: 'Rusak',
  shrinkage: 'Susut',
  spilled: 'Tumpah',
  expired: 'Kedaluwarsa',
}

function money(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function dateTime(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function statusBadge(status: StockOpnameStatus) {
  if (status === 'posted') return 'success'
  if (status === 'counting') return 'warning'
  return 'neutral'
}

function Loading() {
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-label="Memuat data">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="h-36 animate-pulse rounded-3xl bg-muted" />
      ))}
    </div>
  )
}

function ErrorState({ retry }: { retry: () => void }) {
  return (
    <FeedbackState
      variant="error"
      title="Stock Opname belum dapat dimuat"
      description="Periksa koneksi lalu coba lagi."
      action={
        <Button onClick={retry}>
          <RefreshCw /> Coba lagi
        </Button>
      }
    />
  )
}

export function StockOpnamePage() {
  const { session } = inventoryRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const isAdmin = session.user.role === 'admin'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [startOpen, setStartOpen] = useState(false)
  const [scope, setScope] = useState<StockOpnameScope>('full')
  const [selected, setSelected] = useState<string[]>([])
  const input = { page, limit: PAGE_SIZE }
  const query = useQuery({
    queryKey: inventoryKeys.opnames(tenantId, input),
    queryFn: () => listStockOpnames(input),
  })
  const ingredients = useQuery({
    queryKey: inventoryKeys.ingredients(tenantId, {
      page: 1,
      limit: 100,
      isActive: 'true',
    }),
    queryFn: () => listIngredients({ page: 1, limit: 100, isActive: 'true' }),
    enabled: startOpen && isAdmin,
  })
  const create = useMutation({
    mutationFn: () =>
      createStockOpname({
        scope,
        ingredientIds: scope === 'selected' ? selected : undefined,
      }),
    onSuccess: (value) => {
      setStartOpen(false)
      void queryClient.invalidateQueries({
        queryKey: [...inventoryKeys.all(tenantId), 'stock-opnames'],
      })
      void navigate({
        to: '/inventory/stock-opname/$opnameId',
        params: { opnameId: value.id },
      })
    },
    onError: (error) =>
      toast.error(inventoryApiError(error, 'Stock Opname gagal dimulai.')),
  })
  const active = query.data?.items.find((item) => item.status === 'counting')
  const lastPage = Math.max(
    1,
    Math.ceil((query.data?.meta.total ?? 0) / PAGE_SIZE),
  )

  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Stock Opname' }]}
        title="Stock Opname"
        subtitle="Hitung stok fisik dan posting selisih ke ledger secara auditable."
        actions={
          isAdmin ? (
            active ? (
              <Button
                onClick={() =>
                  void navigate({
                    to: '/inventory/stock-opname/$opnameId',
                    params: { opnameId: active.id },
                  })
                }
              >
                <ClipboardCheck /> Lanjutkan hitung
              </Button>
            ) : (
              <Button onClick={() => setStartOpen(true)}>
                <Plus /> Mulai Stock Opname
              </Button>
            )
          ) : undefined
        }
      />

      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : query.data.items.length === 0 ? (
        <FeedbackState
          title="Belum ada Stock Opname"
          description={
            isAdmin
              ? 'Mulai penghitungan stok fisik pertama.'
              : 'Admin belum membuat riwayat Stock Opname.'
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {query.data.items.map((item) => (
            <Link
              key={item.id}
              to="/inventory/stock-opname/$opnameId"
              params={{ opnameId: item.id }}
              className="rounded-[var(--radius-2xl)] outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
            >
              <Card className="h-full transition-colors hover:border-primary/50">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle>{dateTime(item.startedAt)}</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.scope === 'full' ? 'Semua bahan' : 'Bahan terpilih'}{' '}
                      · {item.totals.ingredientCount} bahan
                    </p>
                  </div>
                  <Badge variant={statusBadge(item.status)}>
                    {statusLabels[item.status]}
                  </Badge>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Dihitung</p>
                    <p className="font-semibold">
                      {item.totals.countedCount}/{item.totals.ingredientCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Selisih</p>
                    <p className="font-semibold">
                      {item.totals.adjustedCount} bahan
                    </p>
                  </div>
                  <p className="col-span-2 text-xs text-muted-foreground">
                    Dimulai oleh {item.startedBy.displayName}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {lastPage > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Halaman {page} dari {lastPage}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((value) => value - 1)}
            >
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              disabled={page === lastPage}
              onClick={() => setPage((value) => value + 1)}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={startOpen}
        onOpenChange={setStartOpen}
        title="Mulai Stock Opname"
        description="Sistem menyimpan stok saat setiap bahan dihitung, sehingga transaksi berikutnya tetap terpisah."
        footer={
          <>
            <Button variant="outline" onClick={() => setStartOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={
                create.isPending ||
                ingredients.isPending ||
                (scope === 'selected' && selected.length === 0)
              }
              onClick={() => create.mutate()}
            >
              {create.isPending ? 'Memulai…' : 'Mulai hitung'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Cakupan</legend>
            {(['full', 'selected'] as const).map((value) => (
              <label
                key={value}
                className="flex cursor-pointer gap-3 rounded-2xl border border-border p-4"
              >
                <input
                  type="radio"
                  name="scope"
                  value={value}
                  checked={scope === value}
                  onChange={() => setScope(value)}
                />
                <span>
                  <span className="block text-sm font-semibold">
                    {value === 'full' ? 'Semua bahan aktif' : 'Pilih bahan'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {value === 'full'
                      ? 'Cocok untuk penghitungan gudang berkala.'
                      : 'Cocok untuk pemeriksaan bahan tertentu.'}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {scope === 'selected' ? (
            ingredients.isError ? (
              <p role="alert" className="text-sm text-destructive">
                Daftar bahan gagal dimuat.
              </p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-2xl border border-border p-3">
                {ingredients.data?.items.map((ingredient) => (
                  <label
                    key={ingredient.id}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(ingredient.id)}
                      onChange={(event) =>
                        setSelected((current) =>
                          event.target.checked
                            ? [...current, ingredient.id]
                            : current.filter((id) => id !== ingredient.id),
                        )
                      }
                    />
                    <span className="text-sm">{ingredient.name}</span>
                  </label>
                ))}
              </div>
            )
          ) : null}
        </div>
      </Modal>
    </section>
  )
}

export function StockOpnameDetailPage({ id }: { id: string }) {
  const { session } = inventoryRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const isAdmin = session.user.role === 'admin'
  const queryClient = useQueryClient()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [postOpen, setPostOpen] = useState(false)
  const query = useQuery({
    queryKey: inventoryKeys.opname(tenantId, id),
    queryFn: () => getStockOpname(id),
  })
  const update = (value: StockOpname) => {
    queryClient.setQueryData(inventoryKeys.opname(tenantId, id), value)
    void queryClient.invalidateQueries({
      queryKey: [...inventoryKeys.all(tenantId), 'stock-opnames'],
    })
  }
  const cancel = useMutation({
    mutationFn: (revision: number) => cancelStockOpname(id, revision),
    onSuccess: (value) => {
      setCancelOpen(false)
      update(value)
    },
    onError: (error) =>
      toast.error(inventoryApiError(error, 'Stock Opname gagal dibatalkan.')),
  })
  const post = useMutation({
    mutationFn: (revision: number) => postStockOpname(id, revision),
    onSuccess: (value) => {
      setPostOpen(false)
      update(value)
      void queryClient.invalidateQueries({ queryKey: ['tenant', tenantId] })
      toast.success('Stock Opname berhasil diposting.')
    },
    onError: (error) => {
      if (
        inventoryApiErrorCode(error) === 'STOCK_OPNAME_REVISION_CONFLICT' ||
        inventoryApiErrorCode(error) === 'OPNAME_STOCK_CHANGED'
      )
        void query.refetch()
      toast.error(inventoryApiError(error, 'Stock Opname gagal diposting.'))
    },
  })

  if (query.isPending) return <Loading />
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />
  const value = query.data
  const editable = isAdmin && value.status === 'counting'
  const complete = value.totals.countedCount === value.totals.ingredientCount

  return (
    <section className="space-y-5">
      <Link
        to="/inventory/stock-opname"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Kembali ke Stock Opname
      </Link>
      <PageHeader
        crumbs={[
          { label: 'Inventori' },
          { label: 'Stock Opname', to: '/inventory/stock-opname' },
          { label: dateTime(value.startedAt) },
        ]}
        title="Detail Stock Opname"
        titleAdornment={
          <Badge variant={statusBadge(value.status)}>
            {statusLabels[value.status]}
          </Badge>
        }
        subtitle={`${value.scope === 'full' ? 'Semua bahan' : 'Bahan terpilih'} · dimulai ${value.startedBy.displayName}`}
        actions={
          editable ? (
            <>
              <Button
                variant="outline"
                disabled={cancel.isPending || post.isPending}
                onClick={() => setCancelOpen(true)}
              >
                Batalkan
              </Button>
              <Button
                disabled={!complete || cancel.isPending || post.isPending}
                onClick={() => setPostOpen(true)}
              >
                {post.isPending ? 'Memposting…' : 'Posting penyesuaian'}
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Summary
          label="Dihitung"
          value={`${value.totals.countedCount}/${value.totals.ingredientCount}`}
        />
        <Summary
          label="Bahan berselisih"
          value={String(value.totals.adjustedCount)}
        />
        <Summary
          label="Dampak nilai stok"
          value={money(value.totals.netCostDelta)}
        />
      </div>

      {editable && !complete ? (
        <div className="rounded-2xl bg-info-soft px-4 py-3 text-sm text-info-foreground">
          Hitung seluruh bahan sebelum memposting. Stok sistem disimpan saat
          tombol “Simpan hitungan” ditekan.
        </div>
      ) : null}

      <div className="space-y-3">
        {value.lines.map((line) => (
          <LineCard
            key={line.id}
            sheet={value}
            line={line}
            editable={editable}
            tenantId={tenantId}
            onUpdate={update}
          />
        ))}
      </div>

      <Modal
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Batalkan Stock Opname?"
        description="Hitungan yang belum diposting akan disimpan sebagai riwayat batal dan tidak mengubah stok."
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Kembali
            </Button>
            <Button
              variant="destructive"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(value.revision)}
            >
              {cancel.isPending ? 'Membatalkan…' : 'Batalkan Stock Opname'}
            </Button>
          </>
        }
      />
      <Modal
        open={postOpen}
        onOpenChange={setPostOpen}
        title="Posting penyesuaian stok?"
        description="Tindakan ini mengubah batch dan ledger secara permanen. Stock Opname tidak dapat diedit setelah diposting."
        footer={
          <>
            <Button variant="outline" onClick={() => setPostOpen(false)}>
              Periksa lagi
            </Button>
            <Button
              disabled={post.isPending}
              onClick={() => post.mutate(value.revision)}
            >
              {post.isPending ? 'Memposting…' : 'Ya, posting'}
            </Button>
          </>
        }
      />
    </section>
  )
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-bold">{value}</p>
      </CardContent>
    </Card>
  )
}

function LineCard({
  sheet,
  line,
  editable,
  tenantId,
  onUpdate,
}: {
  sheet: StockOpname
  line: StockOpnameLine
  editable: boolean
  tenantId: string
  onUpdate: (value: StockOpname) => void
}) {
  const queryClient = useQueryClient()
  const [counted, setCounted] = useState(
    line.countedQuantity === null ? '' : String(line.countedQuantity),
  )
  const [reason, setReason] = useState<StockOpnameLossReason | ''>(
    line.reason && line.reason !== 'count_correction' ? line.reason : '',
  )
  const [note, setNote] = useState(line.note ?? '')
  const [gainCost, setGainCost] = useState(
    line.gainTotalCost === null ? '' : String(line.gainTotalCost),
  )
  const [gainExpiry, setGainExpiry] = useState(line.gainExpiresOn ?? '')

  useEffect(() => {
    setCounted(
      line.countedQuantity === null ? '' : String(line.countedQuantity),
    )
    setReason(
      line.reason && line.reason !== 'count_correction' ? line.reason : '',
    )
    setNote(line.note ?? '')
    setGainCost(line.gainTotalCost === null ? '' : String(line.gainTotalCost))
    setGainExpiry(line.gainExpiresOn ?? '')
  }, [line])

  const saveCount = useMutation({
    mutationFn: () =>
      countStockOpnameLine(sheet.id, line.ingredientId, {
        expectedRevision: sheet.revision,
        countedQuantity: Number(counted),
      }),
    onSuccess: onUpdate,
    onError: (error) => {
      if (inventoryApiErrorCode(error) === 'STOCK_OPNAME_REVISION_CONFLICT')
        void queryClient.invalidateQueries({
          queryKey: inventoryKeys.opname(tenantId, sheet.id),
        })
      toast.error(inventoryApiError(error, 'Hitungan gagal disimpan.'))
    },
  })
  const saveDetails = useMutation({
    mutationFn: () =>
      updateStockOpnameLine(sheet.id, line.ingredientId, {
        expectedRevision: sheet.revision,
        reason:
          line.variance !== null && line.variance < 0
            ? reason || null
            : undefined,
        note: note || null,
        gainTotalCost:
          line.variance !== null && line.variance > 0
            ? Number(gainCost) || null
            : undefined,
        gainExpiresOn:
          line.variance !== null && line.variance > 0
            ? gainExpiry || null
            : undefined,
      }),
    onSuccess: onUpdate,
    onError: (error) =>
      toast.error(inventoryApiError(error, 'Rincian selisih gagal disimpan.')),
  })
  const totalInitial = line.initialValidQuantity + line.initialExpiredQuantity
  const needsDetails = line.variance !== null && line.variance !== 0
  const countValid =
    /^\d+$/.test(counted) && Number.isSafeInteger(Number(counted))

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{line.ingredientName}</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Awal {totalInitial.toLocaleString('id-ID')}{' '}
            {unitLabels[line.baseUnit]} · valid{' '}
            {line.initialValidQuantity.toLocaleString('id-ID')} · kedaluwarsa{' '}
            {line.initialExpiredQuantity.toLocaleString('id-ID')}
          </p>
        </div>
        {line.variance === null ? (
          <Badge>Belum dihitung</Badge>
        ) : line.variance === 0 ? (
          <Badge variant="success">Sesuai</Badge>
        ) : (
          <Badge variant={line.variance < 0 ? 'danger' : 'info'}>
            {line.variance > 0 ? '+' : ''}
            {line.variance.toLocaleString('id-ID')} {unitLabels[line.baseUnit]}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {editable ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <InputField
              label={`Jumlah fisik (${unitLabels[line.baseUnit]})`}
              inputMode="numeric"
              pattern="[0-9]*"
              value={counted}
              onChange={(event) => setCounted(event.target.value)}
              error={
                counted !== '' && !countValid
                  ? 'Masukkan bilangan bulat nol atau lebih.'
                  : undefined
              }
            />
            <Button
              variant="outline"
              disabled={
                !countValid || saveCount.isPending || saveDetails.isPending
              }
              onClick={() => saveCount.mutate()}
            >
              {saveCount.isPending ? 'Menyimpan…' : 'Simpan hitungan'}
            </Button>
          </div>
        ) : (
          <p className="text-sm">
            Hitungan fisik:{' '}
            <strong>
              {line.countedQuantity?.toLocaleString('id-ID') ?? '—'}{' '}
              {unitLabels[line.baseUnit]}
            </strong>
          </p>
        )}

        {needsDetails ? (
          <div className="grid gap-3 border-t border-border pt-4 md:grid-cols-2">
            {line.variance! < 0 ? (
              <SelectField
                label="Alasan selisih"
                value={reason}
                disabled={!editable}
                onChange={(event) =>
                  setReason(event.target.value as StockOpnameLossReason | '')
                }
              >
                <option value="">Pilih alasan</option>
                {Object.entries(reasonLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectField>
            ) : (
              <InputField
                label="Nilai total tambahan stok (Rp)"
                inputMode="numeric"
                pattern="[0-9]*"
                value={gainCost}
                disabled={!editable}
                onChange={(event) => setGainCost(event.target.value)}
                helperText="Masukkan nilai untuk seluruh jumlah tambahan, bukan harga per unit."
              />
            )}
            {line.variance! > 0 && line.requiresExpiry ? (
              <InputField
                label="Tanggal kedaluwarsa"
                type="date"
                value={gainExpiry}
                disabled={!editable}
                onChange={(event) => setGainExpiry(event.target.value)}
              />
            ) : null}
            <TextareaField
              label="Catatan"
              value={note}
              disabled={!editable}
              onChange={(event) => setNote(event.target.value)}
              className="md:col-span-2"
              maxLength={500}
              placeholder="Opsional"
            />
            {editable ? (
              <div className="md:col-span-2">
                <Button
                  variant="outline"
                  disabled={
                    saveDetails.isPending ||
                    (line.variance! < 0 && !reason) ||
                    (line.variance! > 0 &&
                      (!/^\d+$/.test(gainCost) || Number(gainCost) <= 0)) ||
                    (line.variance! > 0 && line.requiresExpiry && !gainExpiry)
                  }
                  onClick={() => saveDetails.mutate()}
                >
                  {saveDetails.isPending
                    ? 'Menyimpan…'
                    : 'Simpan rincian selisih'}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {line.costDelta !== null && line.variance !== 0 ? (
          <p className="text-xs text-muted-foreground">
            Dampak nilai stok: {money(line.costDelta)} · alokasi pengurangan
            memakai batch kedaluwarsa lebih dahulu, lalu FEFO.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
