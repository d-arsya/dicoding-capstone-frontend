import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import {
  useCancelStockOpname,
  useCountStockOpnameLine,
  usePostStockOpname,
  useStockOpname,
  useUpdateStockOpnameLine,
} from '#/hooks/use-stock-opname'
import type { StockOpname, StockOpnameLine } from '#/lib/api/inventory'
import { apiErrorMessage } from '#/lib/api/errors'
import { formatRupiah } from '#/lib/format'
import { MoneyField } from './components/money-field'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import {
  stockOpnameCountSchema,
  stockOpnameDetailsSchema,
} from './inventory.schema'
import type {
  StockOpnameCountFormValues,
  StockOpnameCountValues,
  StockOpnameDetailsValues,
} from './inventory.schema'
import {
  formatDateTime,
  opnameStatusBadge,
  opnameStatusLabels,
  unitLabels,
} from './inventory-format'
import { useInventorySession } from './use-inventory-session'

const reasonOptions = [
  { label: 'Rusak', value: 'damaged' },
  { label: 'Susut', value: 'shrinkage' },
  { label: 'Tumpah', value: 'spilled' },
  { label: 'Kedaluwarsa', value: 'expired' },
]

export function StockOpnameSheetPage({ id }: { id: string }) {
  const { tenantId, isAdmin } = useInventorySession()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [postOpen, setPostOpen] = useState(false)
  const query = useStockOpname(tenantId, id)
  const cancel = useCancelStockOpname(tenantId, id)
  const post = usePostStockOpname(tenantId, id)

  if (query.isPending)
    return <InventoryLoading count={4} className="lg:grid-cols-2" />
  if (query.isError)
    return (
      <InventoryLoadError
        title="Stock Opname belum dapat dimuat"
        onRetry={() => void query.refetch()}
      />
    )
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
          { label: formatDateTime(value.startedAt) },
        ]}
        title="Detail Stock Opname"
        titleAdornment={
          <Badge variant={opnameStatusBadge(value.status)}>
            {opnameStatusLabels[value.status]}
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
          value={formatRupiah(value.totals.netCostDelta)}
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
              onClick={() =>
                cancel.mutate(value.revision, {
                  onSuccess: () => setCancelOpen(false),
                  onError: (error) =>
                    toast.error(
                      apiErrorMessage(error, 'Stock Opname gagal dibatalkan.'),
                    ),
                })
              }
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
              onClick={() =>
                post.mutate(value.revision, {
                  onSuccess: () => {
                    setPostOpen(false)
                    toast.success('Stock Opname berhasil diposting.')
                  },
                  onError: (error) =>
                    toast.error(
                      apiErrorMessage(error, 'Stock Opname gagal diposting.'),
                    ),
                })
              }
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

type LineCardProps = {
  sheet: StockOpname
  line: StockOpnameLine
  editable: boolean
  tenantId: string
}

function LineCard({ sheet, line, editable, tenantId }: LineCardProps) {
  const variance = line.variance ?? 0
  // `values` re-syncs the inputs whenever the saved line changes.
  const countForm = useForm<
    StockOpnameCountFormValues,
    unknown,
    StockOpnameCountValues
  >({
    resolver: zodResolver(stockOpnameCountSchema),
    mode: 'onTouched',
    values: {
      countedQuantity:
        line.countedQuantity === null ? '' : String(line.countedQuantity),
    },
  })
  const detailsForm = useForm<StockOpnameDetailsValues>({
    resolver: zodResolver(
      stockOpnameDetailsSchema(variance, line.requiresExpiry),
    ),
    mode: 'onTouched',
    values: {
      reason:
        line.reason && line.reason !== 'count_correction' ? line.reason : '',
      note: line.note ?? '',
      gainTotalCost: line.gainTotalCost ?? 0,
      gainExpiresOn: line.gainExpiresOn ?? '',
    },
  })
  const detailErrors = detailsForm.formState.errors
  const saveCount = useCountStockOpnameLine(tenantId, sheet.id)
  const saveDetails = useUpdateStockOpnameLine(tenantId, sheet.id)
  const totalInitial = line.initialValidQuantity + line.initialExpiredQuantity

  const submitCount = countForm.handleSubmit(({ countedQuantity }) =>
    saveCount.mutate(
      {
        ingredientId: line.ingredientId,
        expectedRevision: sheet.revision,
        countedQuantity,
      },
      {
        onError: (error) =>
          toast.error(apiErrorMessage(error, 'Hitungan gagal disimpan.')),
      },
    ),
  )
  const submitDetails = detailsForm.handleSubmit((values) =>
    saveDetails.mutate(
      {
        ingredientId: line.ingredientId,
        expectedRevision: sheet.revision,
        reason: variance < 0 ? values.reason || null : undefined,
        note: values.note || null,
        gainTotalCost: variance > 0 ? values.gainTotalCost || null : undefined,
        gainExpiresOn: variance > 0 ? values.gainExpiresOn || null : undefined,
      },
      {
        onError: (error) =>
          toast.error(
            apiErrorMessage(error, 'Rincian selisih gagal disimpan.'),
          ),
      },
    ),
  )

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
          <form
            noValidate
            onSubmit={submitCount}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <InputField
              label={`Jumlah fisik (${unitLabels[line.baseUnit]})`}
              inputMode="numeric"
              error={countForm.formState.errors.countedQuantity?.message}
              {...countForm.register('countedQuantity')}
            />
            <Button
              type="submit"
              variant="outline"
              disabled={saveCount.isPending || saveDetails.isPending}
            >
              {saveCount.isPending ? 'Menyimpan…' : 'Simpan hitungan'}
            </Button>
          </form>
        ) : (
          <p className="text-sm">
            Hitungan fisik:{' '}
            <strong>
              {line.countedQuantity?.toLocaleString('id-ID') ?? '—'}{' '}
              {unitLabels[line.baseUnit]}
            </strong>
          </p>
        )}

        {variance !== 0 ? (
          <form
            noValidate
            onSubmit={submitDetails}
            className="grid gap-3 border-t border-border pt-4 md:grid-cols-2"
          >
            {variance < 0 ? (
              <Controller
                control={detailsForm.control}
                name="reason"
                render={({ field, fieldState }) => (
                  <DropdownField
                    label="Alasan selisih"
                    placeholder="Pilih alasan"
                    options={reasonOptions}
                    value={field.value}
                    disabled={!editable}
                    onValueChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
            ) : (
              <Controller
                control={detailsForm.control}
                name="gainTotalCost"
                render={({ field, fieldState }) => (
                  <MoneyField
                    id={`opname-gain-cost-${line.id}`}
                    label="Nilai total tambahan stok (Rp)"
                    value={field.value}
                    disabled={!editable}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                    helperText="Masukkan nilai untuk seluruh jumlah tambahan, bukan harga per unit."
                  />
                )}
              />
            )}
            {variance > 0 && line.requiresExpiry ? (
              <InputField
                label="Tanggal kedaluwarsa"
                type="date"
                disabled={!editable}
                error={detailErrors.gainExpiresOn?.message}
                {...detailsForm.register('gainExpiresOn')}
              />
            ) : null}
            <TextareaField
              label="Catatan"
              disabled={!editable}
              className="md:col-span-2"
              placeholder="Opsional"
              error={detailErrors.note?.message}
              {...detailsForm.register('note')}
            />
            {editable ? (
              <div className="md:col-span-2">
                <Button
                  type="submit"
                  variant="outline"
                  disabled={saveDetails.isPending}
                >
                  {saveDetails.isPending
                    ? 'Menyimpan…'
                    : 'Simpan rincian selisih'}
                </Button>
              </div>
            ) : null}
          </form>
        ) : null}

        {line.costDelta !== null && line.variance !== 0 ? (
          <p className="text-xs text-muted-foreground">
            Dampak nilai stok: {formatRupiah(line.costDelta)} · alokasi
            pengurangan memakai batch kedaluwarsa lebih dahulu, lalu FEFO.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
