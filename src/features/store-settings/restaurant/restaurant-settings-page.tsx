import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi } from '@tanstack/react-router'
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ImageUp,
  Receipt,
  ShieldCheck,
  Store,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  useRemoveQrisImage,
  useReplaceQrisImage,
  useRestaurantConfig,
  useTenantPayouts,
  useUpdateRestaurantConfig,
} from '#/hooks/use-restaurant'
import { apiErrorMessage } from '#/lib/api/errors'
import { restaurantConfigSchema } from '../store-settings.schema'
import type {
  RestaurantConfigFormValues,
  RestaurantConfigValues,
} from '../store-settings.schema'

const settingsRoute = getRouteApi('/settings')

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function RestaurantSettingsPage() {
  const { session } = settingsRoute.useRouteContext()
  const tenantId = session.user.tenantId
  const config = useRestaurantConfig(tenantId)
  const payouts = useTenantPayouts(tenantId)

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
      qrisMode: 'manual_proof',
      midtransCredentialMode: 'platform',
      midtransServerKey: '',
      midtransClientKey: '',
      midtransIsProduction: false,
      qrisMdrHandling: 'absorb',
    },
    ...(config.data && {
      values: {
        name: config.data.name,
        city: config.data.city,
        timezone: config.data.timezone,
        qrBaseUrl: config.data.qrBaseUrl,
        orderExpiryMinutes: String(config.data.orderExpiryMinutes),
        qrisMode: config.data.qrisMode,
        midtransCredentialMode: config.data.midtransCredentialMode,
        midtransServerKey: '',
        midtransClientKey: config.data.midtransClientKey ?? '',
        midtransIsProduction: config.data.midtransIsProduction,
        qrisMdrHandling: config.data.qrisMdrHandling,
      },
    }),
  })

  const { errors } = form.formState
  const save = useUpdateRestaurantConfig(tenantId)
  const qris = useReplaceQrisImage(tenantId)
  const removeQris = useRemoveQrisImage(tenantId)

  const qrisMode = useWatch({ control: form.control, name: 'qrisMode' })
  const midtransCredentialMode = useWatch({
    control: form.control,
    name: 'midtransCredentialMode',
  })
  const isMidtransProduction = useWatch({
    control: form.control,
    name: 'midtransIsProduction',
  })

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

  const submit = form.handleSubmit((values) => {
    const { midtransServerKey, ...rest } = values
    const payload = midtransServerKey?.trim()
      ? { ...values, midtransServerKey: midtransServerKey.trim() }
      : rest
    save.mutate(payload, {
      onSuccess: () => toast.success('Konfigurasi restoran disimpan.'),
      onError: (error) =>
        toast.error(apiErrorMessage(error, 'Konfigurasi gagal disimpan.')),
    })
  })

  return (
    <section className="py-2 sm:py-5">
      <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
        Master data
      </p>
      <h1 className="mt-2 text-3xl font-bold">Konfigurasi restoran</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Identitas tenant, URL QR meja, masa berlaku order, dan integrasi
        pembayaran QRIS.
      </p>

      <div className="mt-7 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.6fr)]">
        <div className="space-y-5">
          <Card>
            <CardContent>
              <h2 className="mb-4 text-base font-bold">
                Identitas &amp; Pengaturan Meja
              </h2>
              <form
                noValidate
                id="restaurant-config-form"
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
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                  <CreditCard className="size-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">
                    Pengaturan Pembayaran QRIS
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    Pilih mekanisme verifikasi pembayaran QRIS untuk pelanggan
                    Anda.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer flex-col rounded-xl border p-4 transition-all ${
                      qrisMode === 'manual_proof'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[14px]">QRIS Manual</span>
                      <input
                        type="radio"
                        value="manual_proof"
                        className="size-4 text-primary"
                        {...form.register('qrisMode')}
                      />
                    </div>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      Pelanggan scan gambar QRIS statis lalu mengunggah bukti
                      bayar untuk diverifikasi manual oleh kasir.
                    </p>
                  </label>

                  <label
                    className={`flex cursor-pointer flex-col rounded-xl border p-4 transition-all ${
                      qrisMode === 'midtrans'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[14px] flex items-center gap-1.5">
                        QRIS Otomatis (Midtrans)
                        <Badge
                          variant="success"
                          className="text-[10px] px-1.5 py-0"
                        >
                          Otomatis
                        </Badge>
                      </span>
                      <input
                        type="radio"
                        value="midtrans"
                        className="size-4 text-primary"
                        {...form.register('qrisMode')}
                      />
                    </div>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      Sistem membuat QRIS dinamis per transaksi. Status
                      pembayaran terkonfirmasi otomatis tanpa upload bukti.
                    </p>
                  </label>
                </div>

                {qrisMode === 'midtrans' ? (
                  <div className="mt-5 space-y-5 rounded-2xl border border-border bg-muted/30 p-5">
                    <h3 className="font-bold text-[13px] text-foreground flex items-center gap-2">
                      <ShieldCheck className="size-4 text-primary" />
                      Konfigurasi Akun &amp; Kredensial Midtrans
                    </h3>

                    <div className="space-y-3">
                      <label className="text-[12px] font-semibold text-muted-foreground">
                        Akun Penampung Dana
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label
                          className={`flex cursor-pointer flex-col rounded-xl border p-3.5 bg-card transition-all ${
                            midtransCredentialMode === 'platform'
                              ? 'border-primary ring-1 ring-primary'
                              : 'border-border hover:bg-muted/30'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[13px]">
                              Akun Tumbass Platform
                            </span>
                            <input
                              type="radio"
                              value="platform"
                              className="size-4 text-primary"
                              {...form.register('midtransCredentialMode')}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Dana ditampung pada akun Midtrans Tumbass dan
                            ditransfer berkala ke rekening Anda oleh Admin.
                          </p>
                        </label>

                        <label
                          className={`flex cursor-pointer flex-col rounded-xl border p-3.5 bg-card transition-all ${
                            midtransCredentialMode === 'custom'
                              ? 'border-primary ring-1 ring-primary'
                              : 'border-border hover:bg-muted/30'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[13px]">
                              Akun Midtrans Mandiri
                            </span>
                            <input
                              type="radio"
                              value="custom"
                              className="size-4 text-primary"
                              {...form.register('midtransCredentialMode')}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Gunakan kunci API Midtrans milik restoran Anda
                            sendiri. Dana langsung masuk ke akun Anda.
                          </p>
                        </label>
                      </div>
                    </div>

                    {midtransCredentialMode === 'custom' ? (
                      <div className="space-y-4 rounded-xl border border-border bg-card p-4">
                        <InputField
                          id="midtrans-server-key"
                          label="Midtrans Server Key"
                          type="password"
                          placeholder={
                            config.data.midtransServerKeyMasked
                              ? `Tersimpan: ${config.data.midtransServerKeyMasked} (kosongkan bila tidak diubah)`
                              : 'Contoh: SB-Mid-server-...'
                          }
                          helperText="Kunci rahasia dari Midtrans Dashboard > Settings > Access Keys"
                          error={errors.midtransServerKey?.message}
                          {...form.register('midtransServerKey')}
                        />

                        <InputField
                          id="midtrans-client-key"
                          label="Midtrans Client Key"
                          placeholder="Contoh: SB-Mid-client-..."
                          error={errors.midtransClientKey?.message}
                          {...form.register('midtransClientKey')}
                        />

                        <label className="flex items-center gap-2 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            className="size-4 rounded border-border text-primary"
                            {...form.register('midtransIsProduction')}
                          />
                          <span className="text-[13px] font-medium">
                            Mode Production (Live)
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {isMidtransProduction
                              ? 'Transaksikan dana riil'
                              : 'Mode Sandbox / Percobaan'}
                          </span>
                        </label>
                      </div>
                    ) : null}

                    <div className="space-y-3 pt-2">
                      <label className="text-[12px] font-semibold text-muted-foreground">
                        Penanganan Biaya QRIS MDR (0.7%)
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3.5 hover:bg-muted/30">
                          <input
                            type="radio"
                            value="absorb"
                            className="mt-0.5 size-4 text-primary"
                            {...form.register('qrisMdrHandling')}
                          />
                          <div>
                            <span className="font-semibold text-[13px] block">
                              Ditanggung Restoran (Absorb)
                            </span>
                            <span className="text-[11px] text-muted-foreground block mt-0.5">
                              Pelanggan membayar harga normal. Biaya 0.7%
                              dipotong saat penyaluran dana penjualan.
                            </span>
                          </div>
                        </label>

                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3.5 hover:bg-muted/30">
                          <input
                            type="radio"
                            value="pass_to_customer"
                            className="mt-0.5 size-4 text-primary"
                            {...form.register('qrisMdrHandling')}
                          />
                          <div>
                            <span className="font-semibold text-[13px] block">
                              Dibebankan ke Pelanggan
                            </span>
                            <span className="text-[11px] text-muted-foreground block mt-0.5">
                              Biaya layanan QRIS 0.7% ditambahkan sebagai item
                              terpisah di checkout pelanggan.
                            </span>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  type="submit"
                  form="restaurant-config-form"
                  loading={save.isPending}
                >
                  Simpan konfigurasi
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          {qrisMode === 'manual_proof' ? (
            <Card>
              <CardContent>
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary-soft text-warning-foreground">
                    <ImageUp aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <h2 className="font-bold">QRIS statis</h2>
                    <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                      PNG, JPEG, atau WebP, maksimal 5 MB. Backend akan
                      memvalidasi isi QRIS sebelum mengaktifkannya.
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
          ) : (
            <Card>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-success/10 text-success">
                    <CheckCircle2 className="size-6" />
                  </span>
                  <div>
                    <h2 className="font-bold text-base">Midtrans Aktif</h2>
                    <p className="text-[12px] text-muted-foreground">
                      QRIS dibuat dinamis per transaksi
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-border text-[12px]">
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Kredensial</span>
                    <span className="font-semibold">
                      {midtransCredentialMode === 'platform'
                        ? 'Akun Tumbass'
                        : 'Akun Mandiri'}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Lingkungan</span>
                    <Badge
                      variant={isMidtransProduction ? 'success' : 'warning'}
                    >
                      {isMidtransProduction ? 'Production' : 'Sandbox'}
                    </Badge>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Acquirer</span>
                    <span className="font-semibold">GoPay (QRIS)</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">
                      Beban MDR 0.7%
                    </span>
                    <span className="font-semibold">
                      {form.getValues('qrisMdrHandling') === 'absorb'
                        ? 'Ditanggung Resto'
                        : 'Ditanggung Pelanggan'}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-muted p-3 text-[11px] text-muted-foreground leading-relaxed">
                  Pelanggan akan melihat QRIS otomatis setelah checkout. Kasir
                  tidak perlu memeriksa bukti bayar satu per satu.
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <div className="mt-10 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Wallet className="size-5 text-primary" />
              Penyelesaian Dana &amp; Riwayat Payout
            </h2>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Transparansi penyaluran dana transaksi online dari Admin ke
              rekening restoran Anda.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void payouts.refetch()}
          >
            Segarkan
          </Button>
        </div>

        {payouts.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : payouts.data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card className="p-4 shadow-none">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Penjualan QRIS
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {rupiah.format(payouts.data.summary.totalGrossSales)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Transaksi Midtrans yang berhasil
                </p>
              </Card>

              <Card className="p-4 shadow-none">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Total MDR Provider (0,7%)
                </p>
                <p className="mt-1 text-2xl font-bold text-warning-foreground">
                  {rupiah.format(payouts.data.summary.totalProviderMdr)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Seluruh biaya pemrosesan Midtrans
                </p>
              </Card>

              <Card className="p-4 shadow-none">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  MDR Ditanggung Pelanggan
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {rupiah.format(payouts.data.summary.totalCustomerFees)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Biaya yang menutup potongan MDR
                </p>
              </Card>

              <Card className="p-4 shadow-none">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  MDR Ditanggung Merchant
                </p>
                <p className="mt-1 text-2xl font-bold text-warning-foreground">
                  {rupiah.format(payouts.data.summary.totalMdrDeducted)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Dipotong dari saldo payable restoran
                </p>
              </Card>

              <Card className="p-4 shadow-none bg-primary/5 border-primary/20">
                <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                  Sisa Saldo Siap Payout
                </p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  {rupiah.format(payouts.data.summary.remainingPayableBalance)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Saldo bersih belum ditransfer
                </p>
              </Card>

              <Card className="p-4 shadow-none">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Total Dana Diterima
                </p>
                <p className="mt-1 text-2xl font-bold text-success">
                  {rupiah.format(payouts.data.summary.totalPaidOut)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Termasuk biaya transfer
                </p>
              </Card>
            </div>

            <Card className="overflow-hidden shadow-none">
              <CardContent className="p-0">
                <div className="p-4 border-b border-border">
                  <h3 className="font-bold text-[14px]">
                    Riwayat Transfer dari Admin
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Biaya transfer bank (disbursement fee) ditanggung oleh
                    tenant dan dipotong dari saldo payable.
                  </p>
                </div>

                {payouts.data.payouts.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-[13px]">
                    <Receipt className="mx-auto size-8 text-muted-foreground/50 mb-2" />
                    Belum ada riwayat transfer dana payout.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Dana Ditransfer</TableHead>
                        <TableHead>Biaya Transfer</TableHead>
                        <TableHead>Total Dipotong</TableHead>
                        <TableHead>Rekening Tujuan</TableHead>
                        <TableHead>Bukti</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payouts.data.payouts.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            {item.transferDate}
                          </TableCell>
                          <TableCell className="font-semibold text-success">
                            {rupiah.format(item.transferAmount)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {rupiah.format(item.disbursementFee)}
                          </TableCell>
                          <TableCell className="font-semibold">
                            {rupiah.format(item.totalDeducted)}
                          </TableCell>
                          <TableCell>
                            <div>
                              <span className="font-medium">
                                {item.bankName}
                              </span>{' '}
                              · {item.accountNumber}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              a.n. {item.accountHolderName}
                            </div>
                          </TableCell>
                          <TableCell>
                            {item.proofUrl ? (
                              <a
                                href={item.proofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary underline"
                              >
                                Lihat Bukti <ExternalLink className="size-3" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-muted-foreground">
                                -
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </section>
  )
}
