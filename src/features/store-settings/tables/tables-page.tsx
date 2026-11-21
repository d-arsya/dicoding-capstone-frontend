import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi } from '@tanstack/react-router'
import { Plus, Printer, Search } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { Skeleton } from '#/components/ui/skeleton'
import { TablePagination } from '#/components/ui/table'
import {
  useCreateTable,
  useRotateTableToken,
  useTables,
  useUpdateTable,
} from '#/hooks/use-tables'
import type { RestaurantTable } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import { searchSchema, tableSchema } from '../store-settings.schema'
import type {
  SearchValues,
  TableFormValues,
  TableValues,
} from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')
const tablesRoute = getRouteApi('/settings/tables/')
const PAGE_SIZE = 12
const tableSearchSchema = searchSchema(120)
const emptyTable: TableFormValues = {
  code: '',
  name: '',
  sortOrder: '0',
  isActive: true,
}

export function TablesPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const search = tablesRoute.useSearch()
  const navigate = tablesRoute.useNavigate()
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<RestaurantTable | null>(null)
  const searchForm = useForm<SearchValues>({
    resolver: zodResolver(tableSearchSchema),
    defaultValues: { search: search.search },
  })
  const form = useForm<TableFormValues, unknown, TableValues>({
    resolver: zodResolver(tableSchema),
    mode: 'onTouched',
    defaultValues: emptyTable,
  })
  const { errors } = form.formState
  const tables = useTables(tenantId, {
    page: search.page,
    limit: PAGE_SIZE,
    search: search.search || undefined,
  })
  const create = useCreateTable(tenantId)
  const update = useUpdateTable(tenantId)
  const rotate = useRotateTableToken(tenantId)
  const openTable = (table: RestaurantTable) => {
    setSelected(table)
    form.reset({
      code: table.code,
      name: table.name,
      sortOrder: String(table.sortOrder),
      isActive: table.isActive,
    })
  }
  const openCreate = () => {
    form.reset(emptyTable)
    setOpen(true)
  }
  const submitCreate = form.handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: () => {
        setOpen(false)
        toast.success('Meja berhasil ditambahkan.')
      },
      onError: (error) =>
        toast.error(apiErrorMessage(error, 'Meja gagal ditambahkan.')),
    }),
  )
  const submitUpdate = form.handleSubmit((values) => {
    if (!selected) return
    update.mutate(
      { id: selected.id, ...values },
      {
        onSuccess: () => {
          setSelected(null)
          toast.success('Meja berhasil diperbarui.')
        },
        onError: (error) =>
          toast.error(apiErrorMessage(error, 'Meja gagal diperbarui.')),
      },
    )
  })
  const submitSearch = searchForm.handleSubmit((values) => {
    void navigate({
      search: { page: 1, search: values.search.trim() },
    })
  })

  return (
    <section className="py-2 sm:py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
            Master data
          </p>
          <h1 className="mt-2 text-3xl font-bold">Meja dan QR</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">
            QR tetap berlaku sampai meja dinonaktifkan atau token dirotasi.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus /> Tambah meja
        </Button>
      </div>

      <Card className="mt-7">
        <CardContent>
          <form
            noValidate
            onSubmit={submitSearch}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <InputField
              aria-label="Cari meja"
              leadingIcon={<Search />}
              placeholder="Cari kode atau nama meja"
              error={searchForm.formState.errors.search?.message}
              {...searchForm.register('search')}
            />
            <Button type="submit" size="sm">
              Cari
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="mt-5">
        {tables.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-52" />
            ))}
          </div>
        ) : tables.isError ? (
          <FeedbackState
            variant="error"
            title="Daftar meja tidak dapat dimuat"
            description={apiErrorMessage(
              tables.error,
              'Periksa koneksi lalu coba lagi.',
            )}
            action={
              <Button size="sm" onClick={() => void tables.refetch()}>
                Coba lagi
              </Button>
            }
          />
        ) : tables.data.items.length === 0 ? (
          <FeedbackState
            title="Belum ada meja"
            description="Tambahkan meja pertama untuk menghasilkan QR pemesanan."
            action={
              <Button size="sm" onClick={openCreate}>
                Tambah meja
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tables.data.items.map((table) => (
              <button
                key={table.id}
                type="button"
                onClick={() => openTable(table)}
                className="block rounded-3xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
              >
                <Card className="h-full transition-colors hover:border-primary">
                  <CardContent className="flex items-center gap-4">
                    <div className="rounded-xl border border-border bg-white p-2">
                      <QRCodeSVG
                        value={table.orderingUrl}
                        size={76}
                        aria-label={`QR ${table.name}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <Badge variant={table.isActive ? 'success' : 'neutral'}>
                        {table.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                      <h2 className="mt-2 truncate text-lg font-bold">
                        {table.name}
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        Kode {table.code}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </button>
            ))}
          </div>
        )}
      </div>

      {tables.data && tables.data.meta.total > PAGE_SIZE ? (
        <TablePagination
          className="mt-5 border-t-0 px-0"
          currentPage={search.page}
          totalPages={Math.ceil(tables.data.meta.total / PAGE_SIZE)}
          totalItems={tables.data.meta.total}
          pageSize={PAGE_SIZE}
          onPageChange={(page) =>
            void navigate({ search: (current) => ({ ...current, page }) })
          }
          itemLabel="meja"
        />
      ) : null}

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Tambah meja"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              form="create-table-form"
              loading={create.isPending}
            >
              Simpan
            </Button>
          </>
        }
      >
        <form
          id="create-table-form"
          noValidate
          onSubmit={submitCreate}
          className="space-y-4"
        >
          <InputField
            label="Kode meja"
            placeholder="M01"
            error={errors.code?.message}
            {...form.register('code')}
          />
          <InputField
            label="Nama meja"
            placeholder="Meja 01"
            error={errors.name?.message}
            {...form.register('name')}
          />
          <InputField
            label="Urutan"
            type="number"
            error={errors.sortOrder?.message}
            {...form.register('sortOrder')}
          />
        </form>
      </Modal>

      <Modal
        open={selected !== null}
        onOpenChange={(nextOpen) => !nextOpen && setSelected(null)}
        title={selected?.name ?? 'Kelola meja'}
        description={selected ? `Kode ${selected.code}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Tutup
            </Button>
            <Button
              type="submit"
              form="edit-table-form"
              loading={update.isPending}
            >
              Simpan
            </Button>
          </>
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="mx-auto w-fit rounded-2xl border border-border bg-white p-4">
              <QRCodeSVG
                value={selected.orderingUrl}
                size={180}
                aria-label={`QR ${selected.name}`}
                data-table-qr
              />
            </div>
            <p className="break-all text-center text-[11px] text-muted-foreground">
              {selected.orderingUrl}
            </p>
            <form
              id="edit-table-form"
              noValidate
              onSubmit={submitUpdate}
              className="grid gap-4 sm:grid-cols-2"
            >
              <InputField
                label="Kode meja"
                error={errors.code?.message}
                {...form.register('code')}
              />
              <InputField
                label="Nama meja"
                error={errors.name?.message}
                {...form.register('name')}
              />
              <InputField
                label="Urutan"
                type="number"
                error={errors.sortOrder?.message}
                {...form.register('sortOrder')}
              />
              <label className="flex items-center gap-3 self-end pb-3 text-[13px]">
                <input type="checkbox" {...form.register('isActive')} />
                Meja aktif
              </label>
            </form>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void navigator.clipboard.writeText(selected.orderingUrl)
                }
              >
                Salin URL
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => printTableQr(selected)}
              >
                <Printer /> Cetak QR
              </Button>
              <Button
                size="sm"
                variant="outline"
                loading={rotate.isPending}
                onClick={() =>
                  rotate.mutate(selected.id, {
                    onSuccess: (table) => {
                      setSelected(table)
                      form.setValue('isActive', table.isActive)
                      toast.success('Token QR berhasil dirotasi.')
                    },
                    onError: (error) =>
                      toast.error(
                        apiErrorMessage(error, 'Token QR gagal dirotasi.'),
                      ),
                  })
                }
              >
                Rotasi token QR
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  )
}

function printTableQr(table: RestaurantTable) {
  const qr = document.querySelector<SVGSVGElement>('[data-table-qr]')
  const popup = window.open('', '_blank', 'width=420,height=560')
  if (!qr || !popup) {
    toast.error('Jendela cetak tidak dapat dibuka.')
    popup?.close()
    return
  }

  popup.document.title = `QR ${table.name}`
  popup.document.body.style.margin = '0'
  popup.document.body.style.fontFamily = 'sans-serif'
  const page = popup.document.createElement('main')
  page.style.cssText =
    'display:grid;place-items:center;gap:12px;padding:32px;text-align:center'
  const title = popup.document.createElement('h1')
  title.textContent = table.name
  const code = popup.document.createElement('p')
  code.textContent = `Kode ${table.code}`
  page.append(title, code, qr.cloneNode(true))
  popup.document.body.append(page)
  popup.focus()
  popup.print()
}
