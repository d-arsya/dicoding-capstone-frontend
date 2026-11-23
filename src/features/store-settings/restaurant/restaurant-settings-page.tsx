import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link } from '@tanstack/react-router'
import { BookOpen, Bot, ImageUp, Sparkles, Store } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField, TextareaField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import {
  useRemoveQrisImage,
  useReplaceQrisImage,
  useRestaurantConfig,
  useUpdateRestaurantConfig,
} from '#/hooks/use-restaurant'
import { apiErrorMessage } from '#/lib/api/errors'
import { cn } from '#/lib/utils'
import { restaurantConfigSchema } from '../store-settings.schema'
import type {
  RestaurantConfigFormValues,
  RestaurantConfigValues,
} from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')

// Jam buka, Wi-Fi, reservasi, kebijakan, dan fasilitas diisi di halaman Info restoran.
const KNOWLEDGE_TEMPLATE = `Dapur tutup (last order) 30 menit sebelum resto tutup.
Pembayaran belum menerima kartu debit atau kartu kredit.
Tingkat pedas bisa diminta saat memesan untuk menu yang punya pilihan level pedas.`

export function RestaurantSettingsPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const config = useRestaurantConfig(tenantId)
  const form = useForm<
    RestaurantConfigFormValues,
    unknown,
    RestaurantConfigValues
  >({
    resolver: zodResolver(restaurantConfigSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      city: '',
      timezone: 'Asia/Jakarta',
      qrBaseUrl: '',
      orderExpiryMinutes: '15',
      chatbotEnabled: false,
      chatbotKnowledge: '',
    },
    ...(config.data && {
      values: {
        name: config.data.name,
        city: config.data.city,
        timezone: config.data.timezone,
        qrBaseUrl: config.data.qrBaseUrl,
        orderExpiryMinutes: String(config.data.orderExpiryMinutes),
        chatbotEnabled: config.data.chatbotEnabled,
        chatbotKnowledge: config.data.chatbotKnowledge,
      },
    }),
  })
  const { errors } = form.formState
  const chatbotEnabled = form.watch('chatbotEnabled')
  const chatbotKnowledge = form.watch('chatbotKnowledge') ?? ''
  const save = useUpdateRestaurantConfig(tenantId)
  const qris = useReplaceQrisImage(tenantId)
  const removeQris = useRemoveQrisImage(tenantId)

  if (config.isPending) {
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

  const submit = form.handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: () => toast.success('Konfigurasi restoran disimpan.'),
      onError: (error) =>
        toast.error(apiErrorMessage(error, 'Konfigurasi gagal disimpan.')),
    }),
  )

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
            <form
              noValidate
              onSubmit={submit}
              className="grid gap-4 md:grid-cols-2"
            >
              <InputField
                id="restaurant-name"
                label="Nama restoran"
                error={errors.name?.message}
                {...form.register('name')}
              />
              <InputField
                id="restaurant-city"
                label="Kota"
                error={errors.city?.message}
                {...form.register('city')}
              />
              <InputField
                id="restaurant-timezone"
                label="Zona waktu IANA"
                error={errors.timezone?.message}
                {...form.register('timezone')}
              />
              <InputField
                id="order-expiry"
                label="Batas pembayaran order (menit)"
                type="number"
                error={errors.orderExpiryMinutes?.message}
                {...form.register('orderExpiryMinutes')}
              />
              <div className="md:col-span-2">
                <InputField
                  id="qr-base-url"
                  label="URL dasar QR meja"
                  type="url"
                  helperText="Token meja akan ditambahkan di akhir URL ini."
                  error={errors.qrBaseUrl?.message}
                  {...form.register('qrBaseUrl')}
                />
              </div>

              <div className="md:col-span-2 pt-4 border-t border-border">
                <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Bot aria-hidden="true" className="size-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-[14px]">
                            Asisten Pemesanan AI (Chatbot)
                          </h3>
                          <Badge
                            variant={chatbotEnabled ? 'success' : 'neutral'}
                          >
                            {chatbotEnabled ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                          Mengaktifkan widget percakapan pintar di halaman menu
                          QR meja. Pelanggan dapat memesan makanan, menanyakan
                          opsi menu, dan informasi restoran secara interaktif.
                        </p>
                      </div>
                    </div>
                    <label
                      htmlFor="chatbot-enabled-toggle"
                      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2"
                      style={{
                        backgroundColor: chatbotEnabled
                          ? 'var(--primary)'
                          : 'var(--muted)',
                      }}
                    >
                      <input
                        id="chatbot-enabled-toggle"
                        type="checkbox"
                        className="sr-only"
                        {...form.register('chatbotEnabled')}
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out',
                          chatbotEnabled ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </label>
                  </div>

                  <div className="mt-5 pt-4 border-t border-border">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                        <BookOpen className="size-4 text-primary" />
                        <span>Catatan lain untuk chatbot</span>
                      </div>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium cursor-pointer self-start sm:self-auto"
                        onClick={() => {
                          form.setValue(
                            'chatbotKnowledge',
                            KNOWLEDGE_TEMPLATE,
                            {
                              shouldValidate: true,
                              shouldDirty: true,
                            },
                          )
                          toast.info('Contoh catatan lain dimuat ke form.')
                        }}
                      >
                        <Sparkles className="size-3.5" />
                        Gunakan Contoh Template Resto
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed mb-3">
                      Hal lain yang perlu diketahui asisten AI. Jam buka, Wi-Fi,
                      reservasi, kebijakan, dan fasilitas diisi di halaman{' '}
                      <Link
                        to="/settings/info"
                        className="font-medium text-primary hover:underline"
                      >
                        Info restoran
                      </Link>
                      .
                    </p>
                    <TextareaField
                      id="chatbot-knowledge"
                      rows={8}
                      placeholder="Mis. aturan dapur, menu musiman, atau hal lain yang sering ditanyakan pelanggan..."
                      error={errors.chatbotKnowledge?.message}
                      {...form.register('chatbotKnowledge')}
                    />
                    <div className="mt-1.5 flex justify-end">
                      <span
                        className={cn(
                          'text-[11px]',
                          chatbotKnowledge.length > 4000
                            ? 'text-destructive font-medium'
                            : 'text-muted-foreground',
                        )}
                      >
                        {chatbotKnowledge.length} / 4.000 karakter
                      </span>
                    </div>
                  </div>
                </div>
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
                    qris.mutate(file, {
                      onSuccess: () =>
                        toast.success('QRIS berhasil diperbarui.'),
                      onError: (error) =>
                        toast.error(
                          apiErrorMessage(error, 'QRIS gagal diperbarui.'),
                        ),
                    })
                    event.target.value = ''
                  }}
                />
              </label>
              {config.data.qris ? (
                <Button
                  size="sm"
                  variant="outline"
                  loading={removeQris.isPending}
                  onClick={() =>
                    removeQris.mutate(undefined, {
                      onSuccess: () => toast.success('QRIS dinonaktifkan.'),
                      onError: (error) =>
                        toast.error(
                          apiErrorMessage(error, 'QRIS gagal dihapus.'),
                        ),
                    })
                  }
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
