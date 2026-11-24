import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { ClipboardCheck, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Modal } from '#/components/ui/modal'
import { TablePagination } from '#/components/ui/table'
import { useIngredients } from '#/hooks/use-inventory'
import { useCreateStockOpname, useStockOpnames } from '#/hooks/use-stock-opname'
import { apiErrorMessage } from '#/lib/api/errors'
import { StockOpnameAnalyticsPanel } from './components/inventory-analytics-charts'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { stockOpnameStartSchema } from './inventory.schema'
import type { StockOpnameStartValues } from './inventory.schema'
import {
  PAGE_SIZE,
  formatDateTime,
  opnameStatusBadge,
  opnameStatusLabels,
} from './inventory-format'
import { useInventorySession } from './use-inventory-session'

export function StockOpnamePage() {
  const { tenantId, isAdmin } = useInventorySession()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [startOpen, setStartOpen] = useState(false)
  const query = useStockOpnames(tenantId, { page, limit: PAGE_SIZE })
  const ingredients = useIngredients(
    tenantId,
    { page: 1, limit: 100, isActive: 'true' },
    startOpen && isAdmin,
  )
  const form = useForm<StockOpnameStartValues>({
    resolver: zodResolver(stockOpnameStartSchema),
    mode: 'onTouched',
    defaultValues: { scope: 'full', ingredientIds: [] },
  })
  const scope = form.watch('scope')
  const create = useCreateStockOpname(tenantId)
  const submit = form.handleSubmit((values) =>
    create.mutate(
      {
        scope: values.scope,
        ingredientIds:
          values.scope === 'selected' ? values.ingredientIds : undefined,
      },
      {
        onSuccess: (value) => {
          setStartOpen(false)
          void navigate({
            to: '/inventory/stock-opname/$opnameId',
            params: { opnameId: value.id },
          })
        },
        onError: (error) =>
          toast.error(apiErrorMessage(error, 'Stock Opname gagal dimulai.')),
      },
    ),
  )
  const active = query.data?.items.find((item) => item.status === 'counting')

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
        <InventoryLoading count={4} className="lg:grid-cols-2" />
      ) : query.isError ? (
        <InventoryLoadError
          title="Stock Opname belum dapat dimuat"
          onRetry={() => void query.refetch()}
        />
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
        <>
          <StockOpnameAnalyticsPanel opnames={query.data.items} />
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
                      <CardTitle>{formatDateTime(item.startedAt)}</CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.scope === 'full'
                          ? 'Semua bahan'
                          : 'Bahan terpilih'}{' '}
                        · {item.totals.ingredientCount} bahan
                      </p>
                    </div>
                    <Badge variant={opnameStatusBadge(item.status)}>
                      {opnameStatusLabels[item.status]}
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
        </>
      )}

      {query.data && query.data.meta.total > PAGE_SIZE ? (
        <TablePagination
          className="border-t-0 px-0"
          currentPage={page}
          totalPages={Math.ceil(query.data.meta.total / PAGE_SIZE)}
          totalItems={query.data.meta.total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="Stock Opname"
        />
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
              type="submit"
              form="stock-opname-start-form"
              disabled={create.isPending || ingredients.isPending}
            >
              {create.isPending ? 'Memulai…' : 'Mulai hitung'}
            </Button>
          </>
        }
      >
        <form
          id="stock-opname-start-form"
          noValidate
          onSubmit={submit}
          className="space-y-4"
        >
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Cakupan</legend>
            {(['full', 'selected'] as const).map((value) => (
              <label
                key={value}
                className="flex cursor-pointer gap-3 rounded-2xl border border-border p-4"
              >
                <input type="radio" value={value} {...form.register('scope')} />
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
              <Controller
                control={form.control}
                name="ingredientIds"
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <div className="max-h-64 space-y-2 overflow-y-auto rounded-2xl border border-border p-3">
                      {ingredients.data?.items.map((ingredient) => (
                        <label
                          key={ingredient.id}
                          className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted"
                        >
                          <input
                            type="checkbox"
                            checked={field.value.includes(ingredient.id)}
                            onChange={(event) =>
                              field.onChange(
                                event.target.checked
                                  ? [...field.value, ingredient.id]
                                  : field.value.filter(
                                      (id) => id !== ingredient.id,
                                    ),
                              )
                            }
                          />
                          <span className="text-sm">{ingredient.name}</span>
                        </label>
                      ))}
                    </div>
                    {fieldState.error ? (
                      <p className="text-[11px] font-medium text-destructive">
                        {fieldState.error.message}
                      </p>
                    ) : null}
                  </div>
                )}
              />
            )
          ) : null}
        </form>
      </Modal>
    </section>
  )
}
