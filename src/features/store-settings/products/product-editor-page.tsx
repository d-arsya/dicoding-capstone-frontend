import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { ImageUp, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { MoneyInput } from '#/components/ui/money-input'
import { Skeleton } from '#/components/ui/skeleton'
import {
  useCategories,
  useCreateMenuItem,
  useCreateMenuOptionChoice,
  useCreateMenuOptionGroup,
  useMenuItem,
  useRemoveMenuImage,
  useReplaceMenuImage,
  useUpdateMenuItem,
  useUpdateMenuOptionChoice,
  useUpdateMenuOptionGroup,
} from '#/hooks/use-menu'
import type {
  MenuItem,
  MenuOptionChoice,
  MenuOptionGroup,
} from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import { formatRupiah } from '#/lib/format'
import {
  optionChoiceSchema,
  optionGroupSchema,
  productSchema,
} from '../store-settings.schema'
import { ProductRecommendation } from './product-recommendation'
import type {
  OptionChoiceFormValues,
  OptionChoiceValues,
  OptionGroupFormValues,
  OptionGroupValues,
  ProductFormValues,
  ProductValues,
} from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')

type OptionDialog =
  | { kind: 'group'; group?: MenuOptionGroup | undefined }
  | { kind: 'choice'; groupId: string; choice?: MenuOptionChoice | undefined }
  | null

const emptyProduct: ProductFormValues = {
  categoryId: '',
  name: '',
  description: '',
  price: 0,
  sortOrder: '0',
  isActive: true,
  isAvailable: true,
}

export function ProductEditorPage({ productId }: { productId: string }) {
  const creating = productId === 'new'
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const navigate = useNavigate()
  const categories = useCategories(tenantId, {
    page: 1,
    limit: 100,
    search: '',
  })
  const product = useMenuItem(tenantId, productId, !creating)
  const form = useForm<ProductFormValues, unknown, ProductValues>({
    resolver: zodResolver(productSchema),
    mode: 'onTouched',
    defaultValues: emptyProduct,
    ...(product.data && {
      values: {
        categoryId: product.data.categoryId,
        name: product.data.name,
        description: product.data.description ?? '',
        price: product.data.price,
        sortOrder: String(product.data.sortOrder),
        isActive: product.data.isActive,
        isAvailable: product.data.isAvailable,
      },
    }),
  })
  const { errors } = form.formState
  const createMenu = useCreateMenuItem(tenantId)
  const updateMenu = useUpdateMenuItem(tenantId)
  const image = useReplaceMenuImage(tenantId, productId)
  const removeImage = useRemoveMenuImage(tenantId, productId)

  const submit = form.handleSubmit((values) => {
    const input = { ...values, description: values.description || null }
    const onError = (error: Error) =>
      toast.error(apiErrorMessage(error, 'Produk gagal disimpan.'))
    if (creating) {
      createMenu.mutate(input, {
        onSuccess: async (saved) => {
          toast.success('Produk berhasil disimpan.')
          await navigate({
            to: '/settings/products/$productId',
            params: { productId: saved.id },
            replace: true,
          })
        },
        onError,
      })
    } else {
      updateMenu.mutate(
        { id: productId, ...input },
        {
          onSuccess: () => toast.success('Produk berhasil disimpan.'),
          onError,
        },
      )
    }
  })

  if (categories.isPending || (!creating && product.isPending)) {
    return <Skeleton className="my-5 h-[640px]" />
  }
  if (categories.isError || product.isError) {
    return (
      <FeedbackState
        variant="error"
        title="Produk tidak dapat dimuat"
        description={apiErrorMessage(
          categories.error ?? product.error,
          'Periksa koneksi lalu coba lagi.',
        )}
        action={
          <Button
            size="sm"
            onClick={() =>
              void Promise.all([categories.refetch(), product.refetch()])
            }
          >
            Coba lagi
          </Button>
        }
      />
    )
  }

  return (
    <section className="py-2 sm:py-5">
      <Link
        to="/settings/products"
        search={{ page: 1, search: '', categoryId: undefined }}
        className="text-[12px] font-semibold text-primary hover:underline"
      >
        ← Kembali ke daftar produk
      </Link>
      <h1 className="mt-3 text-3xl font-bold">
        {creating ? 'Tambah produk' : `Edit ${product.data?.name ?? 'produk'}`}
      </h1>

      <form
        noValidate
        onSubmit={submit}
        className="mt-7 grid gap-5 xl:grid-cols-3"
      >
        <Card className="xl:col-span-2">
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <InputField
                label="Nama produk"
                error={errors.name?.message}
                {...form.register('name')}
              />
            </div>
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field, fieldState }) => (
                <DropdownField
                  label="Kategori"
                  placeholder="Pilih kategori"
                  options={categories.data.items.map((category) => ({
                    label: `${category.name}${category.isActive ? '' : ' (nonaktif)'}`,
                    value: category.id,
                  }))}
                  value={field.value}
                  onValueChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={form.control}
              name="price"
              render={({ field, fieldState }) => (
                <MoneyField
                  id="product-price"
                  label="Harga rupiah"
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
            <div className="md:col-span-2">
              <TextareaField
                label="Deskripsi"
                error={errors.description?.message}
                {...form.register('description')}
              />
            </div>
            <InputField
              label="Urutan"
              type="number"
              error={errors.sortOrder?.message}
              {...form.register('sortOrder')}
            />
            <div className="flex flex-col justify-center gap-3 text-[13px]">
              <label className="flex items-center gap-3">
                <input type="checkbox" {...form.register('isActive')} />
                Produk aktif
              </label>
              <label className="flex items-center gap-3">
                <input type="checkbox" {...form.register('isAvailable')} />
                Tersedia secara manual
              </label>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button
                type="submit"
                loading={createMenu.isPending || updateMenu.isPending}
              >
                Simpan produk
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center gap-3">
              <ImageUp className="size-5 text-primary" />
              <h2 className="font-bold">Gambar produk</h2>
            </div>
            {product.data?.image ? (
              <img
                src={product.data.image.url}
                alt={product.data.name}
                className="mt-4 aspect-square w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="mt-4 grid aspect-square place-items-center rounded-2xl border border-dashed border-border bg-muted text-[12px] text-muted-foreground">
                Belum ada gambar
              </div>
            )}
            {creating ? (
              <p className="mt-3 text-[12px] text-muted-foreground">
                Simpan produk sebelum mengunggah gambar.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                <label className="inline-flex h-10 cursor-pointer items-center rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground">
                  {image.isPending ? 'Memproses…' : 'Pilih gambar'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={image.isPending}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) {
                        image.mutate(file, {
                          onSuccess: () =>
                            toast.success('Gambar produk diperbarui.'),
                          onError: (error) =>
                            toast.error(
                              apiErrorMessage(error, 'Gambar gagal diproses.'),
                            ),
                        })
                      }
                      event.target.value = ''
                    }}
                  />
                </label>
                {product.data?.image ? (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={removeImage.isPending}
                    onClick={() =>
                      removeImage.mutate(undefined, {
                        onSuccess: () =>
                          toast.success('Gambar produk dihapus.'),
                        onError: (error) =>
                          toast.error(
                            apiErrorMessage(error, 'Gambar gagal dihapus.'),
                          ),
                      })
                    }
                  >
                    Hapus
                  </Button>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </form>

      {!creating && product.data ? (
        <>
          <ProductOptions tenantId={tenantId} product={product.data} />
          <ProductRecommendation tenantId={tenantId} product={product.data} />
        </>
      ) : null}
    </section>
  )
}

function ProductOptions({
  tenantId,
  product,
}: {
  tenantId: string
  product: MenuItem
}) {
  const [optionDialog, setOptionDialog] = useState<OptionDialog>(null)
  const groupForm = useForm<OptionGroupFormValues, unknown, OptionGroupValues>({
    resolver: zodResolver(optionGroupSchema),
    mode: 'onTouched',
  })
  const choiceForm = useForm<
    OptionChoiceFormValues,
    unknown,
    OptionChoiceValues
  >({
    resolver: zodResolver(optionChoiceSchema),
    mode: 'onTouched',
  })
  const createGroup = useCreateMenuOptionGroup(tenantId, product.id)
  const updateGroup = useUpdateMenuOptionGroup(tenantId, product.id)
  const createChoice = useCreateMenuOptionChoice(tenantId, product.id)
  const updateChoice = useUpdateMenuOptionChoice(tenantId, product.id)
  const callbacks = {
    onSuccess: () => {
      setOptionDialog(null)
      toast.success('Opsi produk berhasil disimpan.')
    },
    onError: (error: Error) =>
      toast.error(apiErrorMessage(error, 'Opsi produk gagal disimpan.')),
  }
  const close = () => setOptionDialog(null)

  const openGroup = (group?: MenuOptionGroup) => {
    setOptionDialog({ kind: 'group', group })
    groupForm.reset({
      name: group?.name ?? '',
      minSelections: String(group?.minSelections ?? 0),
      maxSelections: String(group?.maxSelections ?? 1),
      sortOrder: String(group?.sortOrder ?? 0),
      isActive: group?.isActive ?? false,
    })
  }
  const openChoice = (groupId: string, choice?: MenuOptionChoice) => {
    setOptionDialog({ kind: 'choice', groupId, choice })
    choiceForm.reset({
      name: choice?.name ?? '',
      priceDelta: choice?.priceDelta ?? 0,
      sortOrder: String(choice?.sortOrder ?? 0),
      isActive: choice?.isActive ?? true,
    })
  }
  const submitGroup = groupForm.handleSubmit((input) => {
    if (optionDialog?.kind !== 'group') return
    if (optionDialog.group) {
      updateGroup.mutate({ id: optionDialog.group.id, ...input }, callbacks)
    } else {
      createGroup.mutate(input, callbacks)
    }
  })
  const submitChoice = choiceForm.handleSubmit((input) => {
    if (optionDialog?.kind !== 'choice') return
    if (optionDialog.choice) {
      updateChoice.mutate({ id: optionDialog.choice.id, ...input }, callbacks)
    } else {
      createChoice.mutate(
        { groupId: optionDialog.groupId, ...input },
        callbacks,
      )
    }
  })
  const groupErrors = groupForm.formState.errors
  const choiceErrors = choiceForm.formState.errors

  return (
    <>
      <Card className="mt-5">
        <CardContent>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Grup opsi</h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Atur pilihan dan tambahan harga yang dapat dipilih pelanggan.
              </p>
            </div>
            <Button size="sm" onClick={() => openGroup()}>
              <Plus /> Grup opsi
            </Button>
          </div>
          {product.optionGroups.length === 0 ? (
            <FeedbackState
              className="mt-5"
              title="Belum ada grup opsi"
              description="Tambahkan ukuran, topping, atau variasi lain bila diperlukan."
            />
          ) : (
            <div className="mt-5 space-y-4">
              {product.optionGroups.map((group) => (
                <article
                  key={group.id}
                  className="rounded-2xl border border-border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong>{group.name}</strong>
                        <Badge variant={group.isActive ? 'success' : 'neutral'}>
                          {group.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[12px] text-muted-foreground">
                        Pilih {group.minSelections}–{group.maxSelections}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openGroup(group)}
                      >
                        Edit
                      </Button>
                      <Button size="sm" onClick={() => openChoice(group.id)}>
                        Tambah pilihan
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 divide-y divide-border">
                    {group.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => openChoice(group.id, choice)}
                        className="flex w-full items-center justify-between gap-3 py-3 text-left text-[13px] hover:text-primary"
                      >
                        <span>{choice.name}</span>
                        <span className="flex items-center gap-2">
                          <span>{formatRupiah(choice.priceDelta)}</span>
                          <Badge
                            variant={choice.isActive ? 'success' : 'neutral'}
                          >
                            {choice.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </span>
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={optionDialog?.kind === 'group'}
        onOpenChange={(open) => !open && close()}
        title="Grup opsi"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Batal
            </Button>
            <Button
              type="submit"
              form="option-group-form"
              loading={createGroup.isPending || updateGroup.isPending}
            >
              Simpan
            </Button>
          </>
        }
      >
        <form
          id="option-group-form"
          noValidate
          onSubmit={submitGroup}
          className="space-y-4"
        >
          <InputField
            label="Nama"
            error={groupErrors.name?.message}
            {...groupForm.register('name')}
          />
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Minimal pilihan"
              type="number"
              error={groupErrors.minSelections?.message}
              {...groupForm.register('minSelections')}
            />
            <InputField
              label="Maksimal pilihan"
              type="number"
              error={groupErrors.maxSelections?.message}
              {...groupForm.register('maxSelections')}
            />
          </div>
          <InputField
            label="Urutan"
            type="number"
            error={groupErrors.sortOrder?.message}
            {...groupForm.register('sortOrder')}
          />
          <label className="flex items-center gap-3 text-[13px]">
            <input type="checkbox" {...groupForm.register('isActive')} />
            Aktif
          </label>
        </form>
      </Modal>

      <Modal
        open={optionDialog?.kind === 'choice'}
        onOpenChange={(open) => !open && close()}
        title="Pilihan opsi"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Batal
            </Button>
            <Button
              type="submit"
              form="option-choice-form"
              loading={createChoice.isPending || updateChoice.isPending}
            >
              Simpan
            </Button>
          </>
        }
      >
        <form
          id="option-choice-form"
          noValidate
          onSubmit={submitChoice}
          className="space-y-4"
        >
          <InputField
            label="Nama"
            error={choiceErrors.name?.message}
            {...choiceForm.register('name')}
          />
          <Controller
            control={choiceForm.control}
            name="priceDelta"
            render={({ field, fieldState }) => (
              <MoneyField
                id="option-price-delta"
                label="Tambahan harga"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <InputField
            label="Urutan"
            type="number"
            error={choiceErrors.sortOrder?.message}
            {...choiceForm.register('sortOrder')}
          />
          <label className="flex items-center gap-3 text-[13px]">
            <input type="checkbox" {...choiceForm.register('isActive')} />
            Aktif
          </label>
        </form>
      </Modal>
    </>
  )
}

type MoneyFieldProps = {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  error?: string | undefined
}

function MoneyField({ id, label, value, onChange, error }: MoneyFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[11px] font-semibold text-muted-foreground"
      >
        {label}
      </label>
      <MoneyInput id={id} value={value} onChange={onChange} invalid={!!error} />
      {error ? (
        <span className="text-[11px] font-medium text-destructive">
          {error}
        </span>
      ) : null}
    </div>
  )
}
