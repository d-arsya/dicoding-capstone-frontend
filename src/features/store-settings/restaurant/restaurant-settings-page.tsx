import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { ImageUp, Store } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import {
  getRestaurantConfig,
  masterDataKeys,
  removeQrisImage,
  replaceQrisImage,
  updateRestaurantConfig,
} from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'

const settingsRoute = getRouteApi('/settings')

interface ConfigForm {
  name: string
  city: string
  timezone: string
  qrBaseUrl: string
  orderExpiryMinutes: string
}

export function RestaurantSettingsPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const queryClient = useQueryClient()
  const config = useQuery({
    queryKey: masterDataKeys.restaurant(tenantId),
    queryFn: getRestaurantConfig,
  })
  const [form, setForm] = useState<ConfigForm>({
    name: '',
    city: '',
    timezone: 'Asia/Jakarta',
    qrBaseUrl: '',
    orderExpiryMinutes: '15',
  })

  useEffect(() => {
    if (!config.data) return
    setForm({
      name: config.data.name,
      city: config.data.city,
      timezone: config.data.timezone,
      qrBaseUrl: config.data.qrBaseUrl,
      orderExpiryMinutes: String(config.data.orderExpiryMinutes),
    })
  }, [config.data])

  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: masterDataKeys.restaurant(tenantId),
    })
  const save = useMutation({
    mutationFn: () =>
      updateRestaurantConfig({
        ...form,
        orderExpiryMinutes: Number(form.orderExpiryMinutes),
      }),
    onSuccess: async () => {
      await refresh()
      toast.success('Konfigurasi restoran disimpan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Konfigurasi gagal disimpan.')),
  })
  const qris = useMutation({
    mutationFn: replaceQrisImage,
    onSuccess: async () => {
      await refresh()
      toast.success('QRIS berhasil diperbarui.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'QRIS gagal diperbarui.')),
  })
  const removeQris = useMutation({
    mutationFn: removeQrisImage,
    onSuccess: async () => {
      await refresh()
      toast.success('QRIS dinonaktifkan.')
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'QRIS gagal dihapus.')),
  })

  if (config.isPending) return <RestaurantLoading />
  if (config.isError) {
    return (
      <FeedbackState
        variant="error"
        title="Konfigurasi tidak dapat dimuat"
        description={apiErrorMessage(
          config.error,
          'Periksa koneksi lalu coba lagi.',
        )}
        action={
          <Button size="sm" onClick={() => void config.refetch()}>
            Coba lagi
          </Button>
        }
      />
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <section className="py-2 sm:py-5">
      <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
        Master data
      </p>
      <h1 className="mt-2 text-3xl font-bold">Konfigurasi restoran</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Identitas tenant, URL QR meja, masa berlaku order, dan QRIS aktif.
      </p>

      <div className="mt-7 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.6fr)]">
        <Card>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
              <InputField
                id="restaurant-name"
                label="Nama restoran"
                required
                maxLength={120}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
              <InputField
                id="restaurant-city"
                label="Kota"
                required
                maxLength={120}
                value={form.city}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    city: event.target.value,
                  }))
                }
              />
              <InputField
                id="restaurant-timezone"
                label="Zona waktu IANA"
                required
                value={form.timezone}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    timezone: event.target.value,
                  }))
                }
              />
              <InputField
                id="order-expiry"
                label="Batas pembayaran order (menit)"
                type="number"
                min={5}
                max={120}
                required
                value={form.orderExpiryMinutes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    orderExpiryMinutes: event.target.value,
                  }))
                }
              />
              <div className="md:col-span-2">
                <InputField
                  id="qr-base-url"
                  label="URL dasar QR meja"
                  type="url"
                  required
                  helperText="Token meja akan ditambahkan di akhir URL ini."
                  value={form.qrBaseUrl}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      qrBaseUrl: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit" loading={save.isPending}>
                  Simpan konfigurasi
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary-soft text-warning-foreground">
                <ImageUp aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="font-bold">QRIS statis</h2>
                <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                  PNG, JPEG, atau WebP, maksimal 5 MB. Backend akan memvalidasi
                  isi QRIS sebelum mengaktifkannya.
                </p>
              </div>
            </div>
            {config.data.qris ? (
              <img
                src={config.data.qris.qrisUrl}
                alt="QRIS restoran aktif"
                className="mx-auto mt-5 aspect-square w-full max-w-64 rounded-2xl border border-border object-contain p-3"
              />
            ) : (
              <div className="mt-5 grid min-h-48 place-items-center rounded-2xl border border-dashed border-border bg-muted text-center">
                <div>
                  <Store className="mx-auto size-7 text-muted-foreground" />
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    QRIS belum dikonfigurasi
                  </p>
                </div>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <label className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground">
                {qris.isPending ? 'Mengunggah…' : 'Pilih gambar QRIS'}
                <input
                  type="file"
                  className="sr-only"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={qris.isPending}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (!file) return
                    if (file.size > 5 * 1024 * 1024) {
                      toast.error('Ukuran gambar QRIS maksimal 5 MB.')
                      return
                    }
                    qris.mutate(file)
                    event.target.value = ''
                  }}
                />
              </label>
              {config.data.qris ? (
                <Button
                  size="sm"
                  variant="outline"
                  loading={removeQris.isPending}
                  onClick={() => removeQris.mutate()}
                >
                  Hapus QRIS
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function RestaurantLoading() {
  return (
    <div className="space-y-5 py-5">
      <Skeleton className="h-10 w-72" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </div>
  )
}
