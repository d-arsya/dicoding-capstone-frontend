import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, SearchInput } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { TablePagination } from '#/components/ui/table'
import {
  useCreateIngredient,
  useIngredients,
  useUpdateIngredient,
} from '#/hooks/use-inventory'
import type { Ingredient, IngredientListInput } from '#/lib/api/inventory'
import { apiErrorMessage } from '#/lib/api/errors'
import { WarehouseAnalyticsPanel } from './components/inventory-analytics-charts'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { ingredientSchema } from './inventory.schema'
import type { IngredientFormValues, IngredientValues } from './inventory.schema'
import { PAGE_SIZE, stockLabels, unitLabels } from './inventory-format'
import { useInventorySession } from './use-inventory-session'

const unitOptions = [
  { label: 'Gram', value: 'gram' },
  { label: 'Mililiter', value: 'milliliter' },
  { label: 'Buah', value: 'piece' },
]

export function WarehousePage() {
  const { tenantId, isAdmin } = useInventorySession()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [unit, setUnit] = useState('all')
  const [status, setStatus] = useState('all')
  const [active, setActive] = useState('all')
  const [editing, setEditing] = useState<Ingredient | 'new' | null>(null)
  const query = useIngredients(tenantId, {
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    baseUnit:
      unit === 'all' ? undefined : (unit as IngredientListInput['baseUnit']),
    stockStatus:
      status === 'all'
        ? undefined
        : (status as IngredientListInput['stockStatus']),
    isActive:
      active === 'all'
        ? undefined
        : (active as IngredientListInput['isActive']),
  })
  const filterBy = (setFilter: (value: string) => void) => (value: string) => {
    setFilter(value)
    setPage(1)
  }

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
      <WarehouseAnalyticsPanel tenantId={tenantId} />
      <Card>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <SearchInput
            value={search}
            onChange={(event) => filterBy(setSearch)(event.target.value)}
            placeholder="Cari bahan"
          />
          <DropdownField
            ariaLabel="Filter unit"
            options={[{ label: 'Semua unit', value: 'all' }, ...unitOptions]}
            value={unit}
            onValueChange={filterBy(setUnit)}
          />
          <DropdownField
            ariaLabel="Filter stok"
            options={[
              { label: 'Semua status stok', value: 'all' },
              { label: 'Tersedia', value: 'in_stock' },
              { label: 'Menipis', value: 'low_stock' },
              { label: 'Habis', value: 'out_of_stock' },
            ]}
            value={status}
            onValueChange={filterBy(setStatus)}
          />
          <DropdownField
            ariaLabel="Filter aktif"
            options={[
              { label: 'Semua bahan', value: 'all' },
              { label: 'Aktif', value: 'true' },
              { label: 'Nonaktif', value: 'false' },
            ]}
            value={active}
            onValueChange={filterBy(setActive)}
          />
        </CardContent>
      </Card>
      {query.isPending ? (
        <InventoryLoading />
      ) : query.isError ? (
        <InventoryLoadError onRetry={() => void query.refetch()} />
      ) : query.data.items.length === 0 ? (
        <FeedbackState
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
      {query.data && query.data.meta.total > PAGE_SIZE ? (
        <TablePagination
          className="mt-5 border-t-0 px-0"
          currentPage={page}
          totalPages={Math.ceil(query.data.meta.total / PAGE_SIZE)}
          totalItems={query.data.meta.total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="bahan"
        />
      ) : null}
      {editing ? (
        <IngredientDialog
          tenantId={tenantId}
          ingredient={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  )
}

function FieldLabel({ children }: { children: string }) {
  return (
    <span className="text-xs font-semibold text-muted-foreground">
      {children}
    </span>
  )
}

type IngredientDialogProps = {
  tenantId: string
  ingredient: Ingredient | null
  onClose: () => void
}

function IngredientDialog({
  tenantId,
  ingredient,
  onClose,
}: IngredientDialogProps) {
  const form = useForm<IngredientFormValues, unknown, IngredientValues>({
    resolver: zodResolver(ingredientSchema),
    mode: 'onTouched',
    defaultValues: {
      name: ingredient?.name ?? '',
      baseUnit: ingredient?.baseUnit ?? 'gram',
      lowStockThreshold: String(ingredient?.lowStockThreshold ?? 0),
      requiresExpiry: ingredient?.requiresExpiry ?? false,
      isActive: ingredient?.isActive ?? true,
    },
  })
  const { errors } = form.formState
  const create = useCreateIngredient(tenantId)
  const update = useUpdateIngredient(tenantId)
  const submit = form.handleSubmit(({ baseUnit, isActive, ...values }) => {
    const callbacks = {
      onSuccess: () => {
        onClose()
        toast.success(ingredient ? 'Bahan diperbarui.' : 'Bahan ditambahkan.')
      },
      onError: (error: Error) =>
        toast.error(apiErrorMessage(error, 'Bahan gagal disimpan.')),
    }
    // The backend fixes the base unit at creation, so updates never send it.
    if (ingredient) {
      update.mutate({ id: ingredient.id, ...values, isActive }, callbacks)
    } else create.mutate({ ...values, baseUnit }, callbacks)
  })
  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={ingredient ? 'Edit bahan' : 'Tambah bahan'}
      description="Jumlah menggunakan unit dasar backend."
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <InputField
          label="Nama bahan"
          error={errors.name?.message}
          {...form.register('name')}
        />
        <Controller
          control={form.control}
          name="baseUnit"
          render={({ field }) => (
            <DropdownField
              label="Unit dasar"
              disabled={Boolean(ingredient)}
              options={unitOptions}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
        <InputField
          label="Batas minimum"
          type="number"
          error={errors.lowStockThreshold?.message}
          {...form.register('lowStockThreshold')}
        />
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" {...form.register('requiresExpiry')} /> Wajib
          tanggal kedaluwarsa
        </label>
        {ingredient ? (
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" {...form.register('isActive')} /> Bahan aktif
          </label>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={create.isPending || update.isPending}>
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  )
}
