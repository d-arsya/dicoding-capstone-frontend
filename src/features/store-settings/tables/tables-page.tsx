import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import {
  createTable,
  listTables,
  masterDataKeys,
  rotateTableToken,
  updateTable,
} from '#/lib/api/master-data'
import type { RestaurantTable } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'

const settingsRoute = getRouteApi('/settings')
const tablesRoute = getRouteApi('/settings/tables/')
const PAGE_SIZE = 12

export function TablesPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const search = tablesRoute.useSearch()
  const navigate = tablesRoute.useNavigate()
  const queryClient = useQueryClient()
  const [searchDraft, setSearchDraft] = useState(search.search)
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<RestaurantTable | null>(null)
  const [form, setForm] = useState({ code: '', name: '', sortOrder: '0' })
  const input = {
    page: search.page,
    limit: PAGE_SIZE,
    search: search.search || undefined,
  }
  const tables = useQuery({
    queryKey: masterDataKeys.tables(tenantId, input),
    queryFn: () => listTables(input),
  })
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: [...masterDataKeys.all(tenantId), 'tables'],
    })
  const create = useMutation({
    mutationFn: () =>
      createTable({
        code: form.code,
        name: form.name,
        sortOrder: Number(form.sortOrder),
        isActive: true,
      }),
    onSuccess: async () => {
      await invalidate()
      setOpen(false)
      setForm({ code: '', name: '', sortOrder: '0' })
      toast.success('Meja berhasil ditambahkan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Meja gagal ditambahkan.')),
  })
  const update = useMutation({
    mutationFn: () =>
      updateTable(selected!.id, {
        code: form.code,
        name: form.name,
        sortOrder: Number(form.sortOrder),
        isActive: selected!.isActive,
      }),
    onSuccess: async () => {
      await invalidate()
      setSelected(null)
      toast.success('Meja berhasil diperbarui.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Meja gagal diperbarui.')),
  })
  const rotate = useMutation({
    mutationFn: rotateTableToken,
    onSuccess: async (table) => {
      await invalidate()
      setSelected(table)
      toast.success('Token QR berhasil dirotasi.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Token QR gagal dirotasi.')),
  })
  const openTable = (table: RestaurantTable) => {
    setSelected(table)
    setForm({
      code: table.code,
      name: table.name,
      sortOrder: String(table.sortOrder),
    })
  }
  const openCreate = () => {
    setForm({ code: '', name: '', sortOrder: '0' })
    setOpen(true)
  }
  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    void navigate({
      search: { page: 1, search: searchDraft.trim() },
    })
  }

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
            onSubmit={submitSearch}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <InputField
              aria-label="Cari meja"
              leadingIcon={<Search />}
              placeholder="Cari kode atau nama meja"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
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
        <div className="mt-5 flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={search.page <= 1}
            onClick={() =>
              void navigate({
                search: (current) => ({
                  ...current,
                  page: Math.max(1, current.page - 1),
                }),
              })
            }
          >
            Sebelumnya
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={search.page * PAGE_SIZE >= tables.data.meta.total}
            onClick={() =>
              void navigate({
                search: (current) => ({ ...current, page: current.page + 1 }),
              })
            }
          >
            Berikutnya
          </Button>
        </div>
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
              disabled={!form.code.trim() || !form.name.trim()}
              loading={create.isPending}
              onClick={() => create.mutate()}
            >
              Simpan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Kode meja"
            required
            maxLength={40}
            placeholder="M01"
            value={form.code}
            onChange={(event) =>
              setForm((current) => ({ ...current, code: event.target.value }))
            }
          />
          <InputField
            label="Nama meja"
            required
            maxLength={120}
            placeholder="Meja 01"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
          />
          <InputField
            label="Urutan"
            type="number"
            min={0}
            value={form.sortOrder}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                sortOrder: event.target.value,
              }))
            }
          />
        </div>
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
            <Button loading={update.isPending} onClick={() => update.mutate()}>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Kode meja"
                required
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    code: event.target.value,
                  }))
                }
              />
              <InputField
                label="Nama meja"
                required
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
              <InputField
                label="Urutan"
                type="number"
                min={0}
                value={form.sortOrder}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    sortOrder: event.target.value,
                  }))
                }
              />
              <label className="flex items-center gap-3 self-end pb-3 text-[13px]">
                <input
                  type="checkbox"
                  checked={selected.isActive}
                  onChange={(event) =>
                    setSelected((current) =>
                      current
                        ? { ...current, isActive: event.target.checked }
                        : current,
                    )
                  }
                />
                Meja aktif
              </label>
            </div>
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
                onClick={() => rotate.mutate(selected.id)}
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
