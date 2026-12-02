import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link } from '@tanstack/react-router'
import { FolderPlus, Pencil, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { Skeleton } from '#/components/ui/skeleton'
import { TablePagination } from '#/components/ui/table'
import {
  useCategories,
  useCreateCategory,
  useMenuItems,
  useSetMenuItemActive,
  useUpdateCategory,
} from '#/hooks/use-menu'
import type { Category } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import { formatRupiah } from '#/lib/format'
import { categorySchema, searchSchema } from '../store-settings.schema'
import { CategoryRoleField } from './category-role-field'
import type {
  CategoryFormValues,
  CategoryValues,
  SearchValues,
} from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')
const productsRoute = getRouteApi('/settings/products/')
const PAGE_SIZE = 10
const menuSearchSchema = searchSchema(160)
const emptyCategory: CategoryFormValues = {
  name: '',
  description: '',
  sortOrder: '0',
  isActive: true,
}

export function ProductsPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const search = productsRoute.useSearch()
  const navigate = productsRoute.useNavigate()
  const [categoryDialog, setCategoryDialog] = useState<Category | 'new' | null>(
    null,
  )
  const searchForm = useForm<SearchValues>({
    resolver: zodResolver(menuSearchSchema),
    defaultValues: { search: search.search },
  })
  const categoryForm = useForm<CategoryFormValues, unknown, CategoryValues>({
    resolver: zodResolver(categorySchema),
    mode: 'onTouched',
    defaultValues: emptyCategory,
  })
  const categoryErrors = categoryForm.formState.errors
  const categories = useCategories(tenantId, {
    page: 1,
    limit: 100,
    search: '',
  })
  const menus = useMenuItems(tenantId, {
    page: search.page,
    limit: PAGE_SIZE,
    search: search.search || undefined,
    categoryId: search.categoryId,
  })
  const createCategory = useCreateCategory(tenantId)
  const updateCategory = useUpdateCategory(tenantId)
  const toggleMenu = useSetMenuItemActive(tenantId)

  const openCategory = (category: Category | 'new') => {
    setCategoryDialog(category)
    categoryForm.reset(
      category === 'new'
        ? emptyCategory
        : {
            name: category.name,
            description: category.description ?? '',
            sortOrder: String(category.sortOrder),
            isActive: category.isActive,
          },
    )
  }
  const submitCategory = categoryForm.handleSubmit((values) => {
    const input = { ...values, description: values.description || null }
    const callbacks = {
      onSuccess: () => {
        setCategoryDialog(null)
        toast.success('Kategori berhasil disimpan.')
      },
      onError: (error: Error) =>
        toast.error(apiErrorMessage(error, 'Kategori gagal disimpan.')),
    }
    if (categoryDialog === 'new') createCategory.mutate(input, callbacks)
    else if (categoryDialog) {
      updateCategory.mutate({ id: categoryDialog.id, ...input }, callbacks)
    }
  })
  const submitSearch = searchForm.handleSubmit((values) => {
    void navigate({
      search: (current) => ({
        ...current,
        page: 1,
        search: values.search.trim(),
      }),
    })
  })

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
            noValidate
            onSubmit={submitSearch}
            className="grid gap-3 md:grid-cols-[minmax(0,1fr)_260px_auto]"
          >
            <InputField
              aria-label="Cari menu"
              placeholder="Cari nama menu"
              leadingIcon={<Search />}
              error={searchForm.formState.errors.search?.message}
              {...searchForm.register('search')}
            />
            <DropdownField
              ariaLabel="Filter kategori"
              options={[
                { label: 'Semua kategori', value: 'all' },
                ...(categories.data?.items ?? []).map((category) => ({
                  label: category.name,
                  value: category.id,
                })),
              ]}
              value={search.categoryId ?? 'all'}
              onValueChange={(value) =>
                void navigate({
                  search: (current) => ({
                    ...current,
                    page: 1,
                    categoryId: value === 'all' ? undefined : value,
                  }),
                })
              }
            />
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
              <Button
                size="sm"
                onClick={() =>
                  void Promise.all([menus.refetch(), categories.refetch()])
                }
              >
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
                          {formatRupiah(menu.price)}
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
                        toggleMenu.mutate(
                          { id: menu.id, isActive: !menu.isActive },
                          {
                            onError: (error) =>
                              toast.error(
                                apiErrorMessage(
                                  error,
                                  'Status menu gagal diubah.',
                                ),
                              ),
                          },
                        )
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
        <TablePagination
          className="mt-5 border-t-0 px-0"
          currentPage={search.page}
          totalPages={Math.ceil(menus.data.meta.total / PAGE_SIZE)}
          totalItems={menus.data.meta.total}
          pageSize={PAGE_SIZE}
          onPageChange={(page) =>
            void navigate({ search: (current) => ({ ...current, page }) })
          }
          itemLabel="menu"
        />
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
              type="submit"
              form="category-form"
              loading={createCategory.isPending || updateCategory.isPending}
            >
              Simpan
            </Button>
          </>
        }
      >
        <form
          id="category-form"
          noValidate
          onSubmit={submitCategory}
          className="space-y-4"
        >
          <InputField
            label="Nama kategori"
            error={categoryErrors.name?.message}
            {...categoryForm.register('name')}
          />
          <TextareaField
            label="Deskripsi"
            error={categoryErrors.description?.message}
            {...categoryForm.register('description')}
          />
          <InputField
            label="Urutan"
            type="number"
            error={categoryErrors.sortOrder?.message}
            {...categoryForm.register('sortOrder')}
          />
          <label className="flex items-center gap-3 text-[13px]">
            <input type="checkbox" {...categoryForm.register('isActive')} />
            Kategori aktif
          </label>
        </form>
        {categoryDialog && categoryDialog !== 'new' ? (
          <div className="mt-4 border-t border-border pt-4">
            <CategoryRoleField
              tenantId={tenantId}
              categoryId={categoryDialog.id}
            />
          </div>
        ) : null}
      </Modal>
    </section>
  )
}
