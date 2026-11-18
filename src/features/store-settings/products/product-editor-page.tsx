import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { ImageUp, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, SelectField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { Skeleton } from '#/components/ui/skeleton'
import {
  createMenuItem,
  createMenuOptionChoice,
  createMenuOptionGroup,
  getMenuItem,
  listCategories,
  masterDataKeys,
  removeMenuImage,
  replaceMenuImage,
  updateMenuItem,
  updateMenuOptionChoice,
  updateMenuOptionGroup,
} from '#/lib/api/master-data'
import type { MenuOptionChoice, MenuOptionGroup } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'

const settingsRoute = getRouteApi('/settings')

interface ProductForm {
  categoryId: string
  name: string
  description: string
  price: string
  sortOrder: string
  isActive: boolean
  isAvailable: boolean
}

type OptionDialog =
  | { kind: 'group'; group?: MenuOptionGroup | undefined }
  | { kind: 'choice'; groupId: string; choice?: MenuOptionChoice | undefined }
  | null

interface OptionForm {
  name: string
  minSelections: string
  maxSelections: string
  priceDelta: string
  sortOrder: string
  isActive: boolean
}

const emptyProduct: ProductForm = {
  categoryId: '',
  name: '',
  description: '',
  price: '',
  sortOrder: '0',
  isActive: true,
  isAvailable: true,
}

export function ProductEditorPage({ productId }: { productId: string }) {
  const creating = productId === 'new'
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ProductForm>(emptyProduct)
  const [optionDialog, setOptionDialog] = useState<OptionDialog>(null)
  const [optionForm, setOptionForm] = useState<OptionForm>({
    name: '',
    minSelections: '0',
    maxSelections: '1',
    priceDelta: '0',
    sortOrder: '0',
    isActive: true,
  })
  const categoriesInput = { page: 1, limit: 100, search: '' }
  const categories = useQuery({
    queryKey: masterDataKeys.categories(tenantId, categoriesInput),
    queryFn: () => listCategories(categoriesInput),
  })
  const product = useQuery({
    queryKey: masterDataKeys.menu(tenantId, productId),
    queryFn: () => getMenuItem(productId),
    enabled: !creating,
  })

  useEffect(() => {
    if (!product.data) return
    setForm({
      categoryId: product.data.categoryId,
      name: product.data.name,
      description: product.data.description ?? '',
      price: String(product.data.price),
      sortOrder: String(product.data.sortOrder),
      isActive: product.data.isActive,
      isAvailable: product.data.isAvailable,
    })
  }, [product.data])

  const invalidate = async (id = productId) => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: [...masterDataKeys.all(tenantId), 'menus'],
      }),
      ...(id === 'new'
        ? []
        : [
            queryClient.invalidateQueries({
              queryKey: masterDataKeys.menu(tenantId, id),
            }),
          ]),
    ])
  }
  const save = useMutation({
    mutationFn: () => {
      const input = {
        categoryId: form.categoryId,
        name: form.name,
        description: form.description || null,
        price: Number(form.price),
        sortOrder: Number(form.sortOrder),
        isActive: form.isActive,
        isAvailable: form.isAvailable,
      }
      return creating ? createMenuItem(input) : updateMenuItem(productId, input)
    },
    onSuccess: async (saved) => {
      await invalidate(saved.id)
      toast.success('Produk berhasil disimpan.')
      if (creating) {
        await navigate({
          to: '/settings/products/$productId',
          params: { productId: saved.id },
          replace: true,
        })
      }
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Produk gagal disimpan.')),
  })
  const image = useMutation({
    mutationFn: (file: File) => replaceMenuImage(productId, file),
    onSuccess: async () => {
      await invalidate()
      toast.success('Gambar produk diperbarui.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Gambar gagal diproses.')),
  })
  const removeImage = useMutation({
    mutationFn: () => removeMenuImage(productId),
    onSuccess: async () => {
      await invalidate()
      toast.success('Gambar produk dihapus.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Gambar gagal dihapus.')),
  })
  const saveOption = useMutation({
    mutationFn: async () => {
      if (!optionDialog) throw new Error('Dialog opsi tidak tersedia')
      if (optionDialog.kind === 'group') {
        const input = {
          name: optionForm.name,
          minSelections: Number(optionForm.minSelections),
          maxSelections: Number(optionForm.maxSelections),
          sortOrder: Number(optionForm.sortOrder),
          isActive: optionForm.isActive,
        }
        await (optionDialog.group
          ? updateMenuOptionGroup(optionDialog.group.id, input)
          : createMenuOptionGroup(productId, input))
        return
      }
      const input = {
        name: optionForm.name,
        priceDelta: Number(optionForm.priceDelta),
        sortOrder: Number(optionForm.sortOrder),
        isActive: optionForm.isActive,
      }
      await (optionDialog.choice
        ? updateMenuOptionChoice(optionDialog.choice.id, input)
        : createMenuOptionChoice(optionDialog.groupId, input))
    },
    onSuccess: async () => {
      await invalidate()
      setOptionDialog(null)
      toast.success('Opsi produk berhasil disimpan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Opsi produk gagal disimpan.')),
  })

  const openGroup = (group?: MenuOptionGroup) => {
    setOptionDialog({ kind: 'group', group })
    setOptionForm({
      name: group?.name ?? '',
      minSelections: String(group?.minSelections ?? 0),
      maxSelections: String(group?.maxSelections ?? 1),
      priceDelta: '0',
      sortOrder: String(group?.sortOrder ?? 0),
      isActive: group?.isActive ?? false,
    })
  }
  const openChoice = (groupId: string, choice?: MenuOptionChoice) => {
    setOptionDialog({ kind: 'choice', groupId, choice })
    setOptionForm({
      name: choice?.name ?? '',
      minSelections: '0',
      maxSelections: '1',
      priceDelta: String(choice?.priceDelta ?? 0),
      sortOrder: String(choice?.sortOrder ?? 0),
      isActive: choice?.isActive ?? true,
    })
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.categoryId) {
      toast.error('Pilih kategori produk.')
      return
    }
    save.mutate()
  }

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

      <form onSubmit={submit} className="mt-7 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <InputField
                label="Nama produk"
                required
                maxLength={160}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </div>
            <SelectField
              label="Kategori"
              required
              value={form.categoryId}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  categoryId: event.target.value,
                }))
              }
            >
              <option value="">Pilih kategori</option>
              {categories.data.items.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive ? '' : ' (nonaktif)'}
                </option>
              ))}
            </SelectField>
            <InputField
              label="Harga rupiah"
              type="number"
              min={0}
              required
              value={form.price}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  price: event.target.value,
                }))
              }
            />
            <div className="md:col-span-2">
              <TextareaField
                label="Deskripsi"
                maxLength={1000}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </div>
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
            <div className="flex flex-col justify-center gap-3 text-[13px]">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isActive: event.target.checked,
                    }))
                  }
                />
                Produk aktif
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isAvailable: event.target.checked,
                    }))
                  }
                />
                Tersedia secara manual
              </label>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" loading={save.isPending}>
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
                      if (file) image.mutate(file)
                      event.target.value = ''
                    }}
                  />
                </label>
                {product.data?.image ? (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={removeImage.isPending}
                    onClick={() => removeImage.mutate()}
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
            {product.data.optionGroups.length === 0 ? (
              <FeedbackState
                className="mt-5"
                title="Belum ada grup opsi"
                description="Tambahkan ukuran, topping, atau variasi lain bila diperlukan."
              />
            ) : (
              <div className="mt-5 space-y-4">
                {product.data.optionGroups.map((group) => (
                  <article
                    key={group.id}
                    className="rounded-2xl border border-border p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <strong>{group.name}</strong>
                          <Badge
                            variant={group.isActive ? 'success' : 'neutral'}
                          >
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
                            <span>{formatMoney(choice.priceDelta)}</span>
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
      ) : null}

      <OptionModal
        state={optionDialog}
        form={optionForm}
        setForm={setOptionForm}
        saving={saveOption.isPending}
        onClose={() => setOptionDialog(null)}
        onSave={() => saveOption.mutate()}
      />
    </section>
  )
}

function OptionModal({
  state,
  form,
  setForm,
  saving,
  onClose,
  onSave,
}: {
  state: OptionDialog
  form: OptionForm
  setForm: (update: (current: OptionForm) => OptionForm) => void
  saving: boolean
  onClose: () => void
  onSave: () => void
}) {
  const group = state?.kind === 'group'
  return (
    <Modal
      open={state !== null}
      onOpenChange={(open) => !open && onClose()}
      title={group ? 'Grup opsi' : 'Pilihan opsi'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            disabled={!form.name.trim()}
            loading={saving}
            onClick={onSave}
          >
            Simpan
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <InputField
          label="Nama"
          required
          value={form.name}
          onChange={(event) =>
            setForm((current) => ({ ...current, name: event.target.value }))
          }
        />
        {group ? (
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Minimal pilihan"
              type="number"
              min={0}
              value={form.minSelections}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  minSelections: event.target.value,
                }))
              }
            />
            <InputField
              label="Maksimal pilihan"
              type="number"
              min={1}
              value={form.maxSelections}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  maxSelections: event.target.value,
                }))
              }
            />
          </div>
        ) : (
          <InputField
            label="Tambahan harga"
            type="number"
            min={0}
            value={form.priceDelta}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                priceDelta: event.target.value,
              }))
            }
          />
        )}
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
        <label className="flex items-center gap-3 text-[13px]">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                isActive: event.target.checked,
              }))
            }
          />
          Aktif
        </label>
      </div>
    </Modal>
  )
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}
