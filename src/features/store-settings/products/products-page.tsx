import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { FolderPlus, Pencil, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, SelectField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { Skeleton } from '#/components/ui/skeleton'
import {
  createCategory,
  listCategories,
  listMenuItems,
  masterDataKeys,
  updateCategory,
  updateMenuItem,
} from '#/lib/api/master-data'
import type { Category } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'

const settingsRoute = getRouteApi('/settings')
const productsRoute = getRouteApi('/settings/products/')
const PAGE_SIZE = 10

interface CategoryForm {
  name: string
  description: string
  sortOrder: string
  isActive: boolean
}

export function ProductsPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const search = productsRoute.useSearch()
  const navigate = productsRoute.useNavigate()
  const queryClient = useQueryClient()
  const [searchDraft, setSearchDraft] = useState(search.search)
  const [categoryDialog, setCategoryDialog] = useState<Category | 'new' | null>(
    null,
  )
  const [categoryForm, setCategoryForm] = useState<CategoryForm>({
    name: '',
    description: '',
    sortOrder: '0',
    isActive: true,
  })
  const categoryInput = { page: 1, limit: 100, search: '' }
  const menuInput = {
    page: search.page,
    limit: PAGE_SIZE,
    search: search.search || undefined,
    categoryId: search.categoryId,
  }
  const categories = useQuery({
    queryKey: masterDataKeys.categories(tenantId, categoryInput),
    queryFn: () => listCategories(categoryInput),
  })
  const menus = useQuery({
    queryKey: masterDataKeys.menus(tenantId, menuInput),
    queryFn: () => listMenuItems(menuInput),
  })
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: [...masterDataKeys.all(tenantId), 'categories'],
      }),
      queryClient.invalidateQueries({
        queryKey: [...masterDataKeys.all(tenantId), 'menus'],
      }),
    ])
  }
  const saveCategory = useMutation({
    mutationFn: () => {
      const input = {
        name: categoryForm.name,
        description: categoryForm.description || null,
        sortOrder: Number(categoryForm.sortOrder),
        isActive: categoryForm.isActive,
      }
      return categoryDialog === 'new'
        ? createCategory(input)
        : updateCategory(categoryDialog!.id, input)
    },
    onSuccess: async () => {
      await invalidate()
      setCategoryDialog(null)
      toast.success('Kategori berhasil disimpan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Kategori gagal disimpan.')),
  })
  const toggleMenu = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateMenuItem(id, { isActive }),
    onSuccess: invalidate,
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Status menu gagal diubah.')),
  })

  const openCategory = (category: Category | 'new') => {
    setCategoryDialog(category)
    setCategoryForm(
      category === 'new'
        ? { name: '', description: '', sortOrder: '0', isActive: true }
        : {
            name: category.name,
            description: category.description ?? '',
            sortOrder: String(category.sortOrder),
            isActive: category.isActive,
          },
    )
  }
  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    void navigate({
      search: (current) => ({
        ...current,
        page: 1,
        search: searchDraft.trim(),
      }),
    })
  }

  return (
    <section className="py-2 sm:py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
            Master data
          </p>
          <h1 className="mt-2 text-3xl font-bold">Menu dan kategori</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">
            Kelola produk, opsi, harga, gambar, dan ketersediaan manual.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => openCategory('new')}>
            <FolderPlus /> Kategori
          </Button>
          <Link
            to="/settings/products/new"
            className={buttonVariants({ variant: 'primary' })}
          >
            <Plus /> Produk
          </Link>
        </div>
      </div>

      <Card className="mt-7">
        <CardContent>
          <form
            onSubmit={submitSearch}
            className="grid gap-3 md:grid-cols-[minmax(0,1fr)_260px_auto]"
          >
            <InputField
              aria-label="Cari menu"
              placeholder="Cari nama menu"
              leadingIcon={<Search />}
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
            />
            <SelectField
              aria-label="Filter kategori"
              value={search.categoryId ?? ''}
              onChange={(event) =>
                void navigate({
                  search: (current) => ({
                    ...current,
                    page: 1,
                    categoryId: event.target.value || undefined,
                  }),
                })
              }
            >
              <option value="">Semua kategori</option>
              {categories.data?.items.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </SelectField>
            <Button type="submit" size="sm">
              Cari
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {categories.data?.items.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => openCategory(category)}
                className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-[12px] hover:bg-muted"
              >
                <span>{category.name}</span>
                <Badge variant={category.isActive ? 'success' : 'neutral'}>
                  {category.isActive ? 'Aktif' : 'Nonaktif'}
                </Badge>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="mt-5">
        {menus.isPending || categories.isPending ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-44" />
            ))}
          </div>
        ) : menus.isError || categories.isError ? (
          <FeedbackState
            variant="error"
            title="Menu tidak dapat dimuat"
            description={apiErrorMessage(
              menus.error ?? categories.error,
              'Periksa koneksi lalu coba lagi.',
            )}
            action={
              <Button size="sm" onClick={() => void invalidate()}>
                Coba lagi
              </Button>
            }
          />
        ) : menus.data.items.length === 0 ? (
          <FeedbackState
            title="Menu belum tersedia"
            description="Tambahkan produk pertama atau ubah filter pencarian."
            action={
              <Link
                to="/settings/products/new"
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                Tambah produk
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {menus.data.items.map((menu) => (
              <Card key={menu.id}>
                <CardContent className="flex gap-4">
                  {menu.image ? (
                    <img
                      src={menu.image.url}
                      alt=""
                      className="size-24 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="grid size-24 shrink-0 place-items-center rounded-xl bg-muted text-[11px] text-muted-foreground">
                      Tanpa foto
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="truncate font-bold">{menu.name}</h2>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                          {formatMoney(menu.price)}
                        </p>
                      </div>
                      <Link
                        to="/settings/products/$productId"
                        params={{ productId: menu.id }}
                        aria-label={`Edit ${menu.name}`}
                        className="rounded-full border border-border p-2 hover:bg-muted"
                      >
                        <Pencil className="size-4" />
                      </Link>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant={menu.isActive ? 'success' : 'neutral'}>
                        {menu.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                      <Badge
                        variant={menu.effectiveAvailable ? 'info' : 'warning'}
                      >
                        {menu.effectiveAvailable
                          ? 'Tersedia'
                          : 'Tidak tersedia'}
                      </Badge>
                    </div>
                    <Button
                      className="mt-3"
                      size="sm"
                      variant="ghost"
                      loading={toggleMenu.isPending}
                      onClick={() =>
                        toggleMenu.mutate({
                          id: menu.id,
                          isActive: !menu.isActive,
                        })
                      }
                    >
                      {menu.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {menus.data && menus.data.meta.total > PAGE_SIZE ? (
        <div className="mt-5 flex items-center justify-end gap-2">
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
          <span className="text-[12px] text-muted-foreground">
            Halaman {search.page}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={search.page * PAGE_SIZE >= menus.data.meta.total}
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
        open={categoryDialog !== null}
        onOpenChange={(open) => !open && setCategoryDialog(null)}
        title={categoryDialog === 'new' ? 'Tambah kategori' : 'Edit kategori'}
        footer={
          <>
            <Button variant="outline" onClick={() => setCategoryDialog(null)}>
              Batal
            </Button>
            <Button
              disabled={!categoryForm.name.trim()}
              loading={saveCategory.isPending}
              onClick={() => saveCategory.mutate()}
            >
              Simpan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Nama kategori"
            required
            maxLength={120}
            value={categoryForm.name}
            onChange={(event) =>
              setCategoryForm((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
          />
          <TextareaField
            label="Deskripsi"
            maxLength={500}
            value={categoryForm.description}
            onChange={(event) =>
              setCategoryForm((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
          />
          <InputField
            label="Urutan"
            type="number"
            min={0}
            value={categoryForm.sortOrder}
            onChange={(event) =>
              setCategoryForm((current) => ({
                ...current,
                sortOrder: event.target.value,
              }))
            }
          />
          <label className="flex items-center gap-3 text-[13px]">
            <input
              type="checkbox"
              checked={categoryForm.isActive}
              onChange={(event) =>
                setCategoryForm((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />
            Kategori aktif
          </label>
        </div>
      </Modal>
    </section>
  )
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}
