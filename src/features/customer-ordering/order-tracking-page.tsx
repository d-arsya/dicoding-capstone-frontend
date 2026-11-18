import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Centrifuge } from 'centrifuge'
import {
  Banknote,
  CheckCircle2,
  Clock3,
  Leaf,
  LoaderCircle,
  QrCode,
  RefreshCw,
  Upload,
  Utensils,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import { clearPendingProof, loadPendingProof, savePendingProof } from './cart'
import {
  getPublicOrder,
  getRealtimeCredentials,
  publicOrderingKeys,
  submitPaymentProof,
} from '#/lib/api/public-ordering'
import type { PublicOrder } from '#/lib/api/public-ordering'
import { apiErrorMessage } from '#/lib/api/errors'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const terminalStatuses = new Set<PublicOrder['status']>([
  'delivered',
  'expired',
])

export function OrderTrackingPage({ orderToken }: { orderToken: string }) {
  const queryClient = useQueryClient()
  const [polling, setPolling] = useState(true)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const expiryRefetched = useRef<string | null>(null)
  const order = useQuery({
    queryKey: publicOrderingKeys.order(orderToken),
    queryFn: () => getPublicOrder(orderToken),
    retry: 1,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => {
      const value = query.state.data
      return polling && value && !terminalStatuses.has(value.status)
        ? 10_000
        : false
    },
  })
  const active = Boolean(order.data && !terminalStatuses.has(order.data.status))

  useEffect(() => {
    if (!order.data) return
    const expiresAt = order.data.expiresAt
    const update = () => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
      )
      setSecondsLeft(remaining)
      if (remaining === 0 && active && expiryRefetched.current !== expiresAt) {
        expiryRefetched.current = expiresAt
        void order.refetch()
      }
    }
    update()
    const timer = window.setInterval(update, 1_000)
    return () => window.clearInterval(timer)
  }, [active, order.data?.expiresAt])

  useEffect(() => {
    if (!active) {
      setPolling(false)
      return
    }
    let disposed = false
    let client: Centrifuge | null = null

    async function connect() {
      try {
        const credentials = await getRealtimeCredentials(orderToken)
        const subscription = credentials.subscriptions.at(0)
        if (!subscription || disposed) throw new Error('REALTIME_UNAVAILABLE')

        client = new Centrifuge(credentials.url, {
          token: credentials.connectionToken,
          getToken: async () =>
            (await getRealtimeCredentials(orderToken)).connectionToken,
        })
        client.on('connected', () => setPolling(false))
        client.on('connecting', () => setPolling(true))
        client.on('disconnected', () => setPolling(true))
        client.on('error', () => setPolling(true))

        const channel = client.newSubscription(subscription.channel, {
          token: subscription.token,
          getToken: async () => {
            const fresh = await getRealtimeCredentials(orderToken)
            return (
              fresh.subscriptions.find(
                (candidate) => candidate.channel === subscription.channel,
              )?.token ?? ''
            )
          },
        })
        channel.on('publication', () => {
          void queryClient.invalidateQueries({
            queryKey: publicOrderingKeys.order(orderToken),
          })
        })
        channel.on('subscribed', () => setPolling(false))
        channel.on('subscribing', () => setPolling(true))
        channel.on('unsubscribed', () => setPolling(true))
        channel.on('error', () => setPolling(true))
        channel.subscribe()
        client.connect()
      } catch {
        if (!disposed) setPolling(true)
      }
    }

    void connect()
    return () => {
      disposed = true
      client?.disconnect()
    }
  }, [active, orderToken, queryClient])

  const proof = useMutation({
    mutationFn: async (file: File) => {
      const pending = loadPendingProof(orderToken, file)
      return submitPaymentProof(orderToken, file, pending, (attempt) =>
        savePendingProof(orderToken, file, attempt),
      )
    },
    onSuccess: () => {
      clearPendingProof(orderToken)
      void order.refetch()
    },
  })

  if (order.isPending) return <TrackingLoading />
  if (order.isError) {
    return (
      <PublicTrackingPage>
        <TrackingHeader />
        <FeedbackState
          className="mx-auto mt-20 max-w-md"
          variant="error"
          title="Pesanan tidak ditemukan"
          description="Tautan pesanan mungkin tidak lengkap atau sudah tidak berlaku. Periksa kembali tautan dari halaman setelah checkout."
          action={
            <Button variant="outline" onClick={() => void order.refetch()}>
              <RefreshCw /> Coba lagi
            </Button>
          }
        />
      </PublicTrackingPage>
    )
  }

  const value = order.data
  const status = statusCopy(value)
  const latestProof = value.proofAttempts.at(-1)

  return (
    <PublicTrackingPage>
      <TrackingHeader invoiceNumber={value.invoiceNumber} />
      <main className="mx-auto grid w-full max-w-4xl gap-5 px-4 py-5 md:grid-cols-[minmax(0,1fr)_300px] md:px-6 md:py-8">
        <section className="space-y-5">
          <Card className="overflow-hidden shadow-none">
            <div className={`p-5 ${status.container}`}>
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-card/80">
                  {status.icon}
                </span>
                <span>
                  <p className="text-[11px] font-bold tracking-[0.12em] uppercase">
                    Status pesanan
                  </p>
                  <h1 className="mt-1 text-[22px] font-bold">{status.title}</h1>
                  <p className="mt-1 text-[12px] leading-5 opacity-80">
                    {status.description}
                  </p>
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 p-5 text-[12px]">
              <Fact label="Meja" value={value.tableName} />
              <Fact label="Nomor pesanan" value={value.invoiceNumber} />
              <Fact
                label="Pembayaran"
                value={paymentLabel(value.paymentMethod)}
              />
              <Fact
                label="Batas pembayaran"
                value={
                  value.status === 'expired'
                    ? 'Sudah berakhir'
                    : formatCountdown(secondsLeft)
                }
              />
            </div>
          </Card>

          {value.paymentMethod === 'cash' &&
          value.paymentStatus === 'pending_payment' ? (
            <Alert variant="info">
              <Banknote />
              <AlertTitle>Bayar tunai ke kasir</AlertTitle>
              <AlertDescription>
                Tunjukkan nomor pesanan {value.invoiceNumber}. Status akan
                berubah setelah kasir mengonfirmasi pembayaran.
              </AlertDescription>
            </Alert>
          ) : null}

          {value.paymentMethod === 'qris' ? (
            <QrisPayment
              order={value}
              latestProof={latestProof}
              uploading={proof.isPending}
              error={
                proof.isError
                  ? apiErrorMessage(
                      proof.error,
                      'Bukti pembayaran belum dapat dikirim.',
                    )
                  : null
              }
              onFile={(file) => proof.mutate(file)}
            />
          ) : null}

          <Card className="p-5 shadow-none">
            <h2 className="text-[16px] font-bold">Rincian pesanan</h2>
            <div className="mt-4 divide-y divide-border">
              {value.items.map((item) => (
                <div key={item.id} className="flex gap-3 py-3 first:pt-0">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-[12px] font-bold">
                    {item.quantity}×
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold">
                      {item.menuName}
                    </span>
                    {item.options.length > 0 ? (
                      <span className="mt-0.5 block text-[10px] text-muted-foreground">
                        {item.options
                          .map((option) => option.choiceName)
                          .join(' · ')}
                      </span>
                    ) : null}
                    {item.note ? (
                      <span className="mt-0.5 block text-[10px] italic text-muted-foreground">
                        “{item.note}”
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[12px] font-bold">
                    {rupiah.format(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </section>

        <aside className="space-y-5">
          <Card className="p-5 shadow-none">
            <h2 className="text-[15px] font-bold">Ringkasan</h2>
            <div className="mt-4 space-y-2 text-[12px]">
              <MoneyRow label="Subtotal" value={value.subtotal} />
              <MoneyRow
                label={`Pajak ${(value.taxRateBps / 100).toLocaleString('id-ID')}%`}
                value={value.taxAmount}
              />
              <div className="border-t border-border pt-3">
                <MoneyRow label="Total" value={value.grandTotal} strong />
              </div>
            </div>
          </Card>

          <Card className="p-5 shadow-none">
            <div className="flex items-center gap-2">
              {polling ? (
                <WifiOff aria-hidden="true" className="size-4 text-warning" />
              ) : (
                <Wifi aria-hidden="true" className="size-4 text-success" />
              )}
              <h2 className="text-[13px] font-bold">
                {polling ? 'Pembaruan berkala' : 'Status terhubung langsung'}
              </h2>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              {polling
                ? 'Status diperiksa otomatis setiap 10 detik karena koneksi realtime belum tersedia.'
                : 'Perubahan dari kasir akan memperbarui halaman ini otomatis.'}
            </p>
            <Button
              className="mt-4 w-full"
              size="sm"
              variant="outline"
              loading={order.isFetching}
              onClick={() => void order.refetch()}
            >
              <RefreshCw /> Perbarui sekarang
            </Button>
          </Card>
        </aside>
      </main>
    </PublicTrackingPage>
  )
}

function QrisPayment({
  order,
  latestProof,
  uploading,
  error,
  onFile,
}: {
  order: PublicOrder
  latestProof: PublicOrder['proofAttempts'][number] | undefined
  uploading: boolean
  error: string | null
  onFile: (file: File) => void
}) {
  const [fileError, setFileError] = useState<string | null>(null)
  const canUpload =
    order.paymentStatus === 'pending_proof' || order.canResubmitPaymentProof
  return (
    <Card className="p-5 shadow-none">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <QrCode aria-hidden="true" />
        </span>
        <span>
          <h2 className="text-[15px] font-bold">Pembayaran QRIS</h2>
          <p className="text-[11px] text-muted-foreground">
            Bayar tepat {rupiah.format(order.grandTotal)}
          </p>
        </span>
      </div>

      {order.qris && canUpload ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-[180px_1fr] sm:items-center">
          <img
            src={order.qris.qrisUrl}
            alt="QRIS restoran"
            className="mx-auto aspect-square w-44 rounded-2xl border border-border bg-white p-2"
          />
          <div>
            <ol className="space-y-2 text-[12px] leading-5 text-muted-foreground">
              <li>1. Scan QR dengan aplikasi pembayaran.</li>
              <li>2. Masukkan total sesuai pesanan.</li>
              <li>3. Simpan lalu unggah bukti pembayaran.</li>
            </ol>
            <label className="mt-4 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground">
              {uploading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              {uploading ? 'Mengirim bukti…' : 'Pilih bukti pembayaran'}
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  if (
                    !['image/jpeg', 'image/png', 'image/webp'].includes(
                      file.type,
                    ) ||
                    file.size <= 0 ||
                    file.size > 5 * 1024 * 1024
                  ) {
                    setFileError(
                      'Gunakan berkas JPEG, PNG, atau WebP maksimal 5 MB.',
                    )
                    return
                  }
                  setFileError(null)
                  onFile(file)
                }}
              />
            </label>
          </div>
        </div>
      ) : null}

      {latestProof?.status === 'pending_verification' ? (
        <Alert className="mt-4" variant="warning">
          <Clock3 />
          <AlertTitle>Bukti sedang diperiksa</AlertTitle>
          <AlertDescription>
            Kasir akan memverifikasi bukti sebelum pesanan diproses.
          </AlertDescription>
        </Alert>
      ) : null}
      {latestProof?.status === 'accepted' ? (
        <Alert className="mt-4" variant="success">
          <CheckCircle2 />
          <AlertTitle>Pembayaran diterima</AlertTitle>
          <AlertDescription>
            Pesanan sudah masuk ke proses restoran.
          </AlertDescription>
        </Alert>
      ) : null}
      {latestProof?.status === 'rejected' ? (
        <Alert className="mt-4" variant="danger">
          <QrCode />
          <AlertTitle>Bukti pembayaran ditolak</AlertTitle>
          <AlertDescription>
            {latestProof.rejectionNote ||
              rejectionCopy(latestProof.rejectionCode)}
            {order.canResubmitPaymentProof
              ? ' Silakan unggah bukti yang benar.'
              : ''}
          </AlertDescription>
        </Alert>
      ) : null}
      {error || fileError ? (
        <Alert className="mt-4" variant="danger">
          <Upload />
          <AlertTitle>Bukti belum terkirim</AlertTitle>
          <AlertDescription>{error ?? fileError}</AlertDescription>
        </Alert>
      ) : null}
    </Card>
  )
}

function statusCopy(order: PublicOrder) {
  if (order.status === 'expired') {
    return {
      title: 'Pesanan kedaluwarsa',
      description:
        'Waktu pembayaran telah berakhir. Hubungi staf bila masih membutuhkan bantuan.',
      container: 'bg-danger-soft text-danger-foreground',
      icon: <Clock3 aria-hidden="true" />,
    }
  }
  if (order.status === 'delivered') {
    return {
      title: 'Pesanan selesai',
      description: 'Pesanan telah diserahkan. Terima kasih sudah memesan.',
      container: 'bg-success-soft text-success-foreground',
      icon: <CheckCircle2 aria-hidden="true" />,
    }
  }
  if (order.status === 'ready') {
    return {
      title: 'Pesanan siap',
      description: 'Pesanan sudah siap disajikan oleh staf restoran.',
      container: 'bg-success-soft text-success-foreground',
      icon: <Utensils aria-hidden="true" />,
    }
  }
  if (order.status === 'processing') {
    return {
      title: 'Pesanan sedang disiapkan',
      description: 'Dapur sedang menyiapkan pesanan Anda.',
      container: 'bg-info-soft text-info-foreground',
      icon: <Utensils aria-hidden="true" />,
    }
  }
  if (order.status === 'paid' || order.paymentStatus === 'paid') {
    return {
      title: 'Pembayaran diterima',
      description: 'Pesanan akan segera diproses oleh restoran.',
      container: 'bg-success-soft text-success-foreground',
      icon: <CheckCircle2 aria-hidden="true" />,
    }
  }
  if (order.paymentStatus === 'pending_verification') {
    return {
      title: 'Menunggu verifikasi QRIS',
      description: 'Bukti pembayaran sudah dikirim dan sedang diperiksa kasir.',
      container: 'bg-warning-soft text-warning-foreground',
      icon: <Clock3 aria-hidden="true" />,
    }
  }
  return {
    title:
      order.paymentMethod === 'cash'
        ? 'Menunggu pembayaran tunai'
        : 'Menunggu pembayaran QRIS',
    description:
      order.paymentMethod === 'cash'
        ? 'Tunjukkan nomor pesanan kepada kasir untuk membayar.'
        : 'Scan QRIS dan unggah bukti pembayaran sebelum waktu habis.',
    container: 'bg-warning-soft text-warning-foreground',
    icon: order.paymentMethod === 'cash' ? <Banknote /> : <QrCode />,
  }
}

function TrackingHeader({ invoiceNumber }: { invoiceNumber?: string }) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 md:px-6">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary text-secondary">
          <Leaf aria-hidden="true" className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-bold">Status pesanan</span>
          <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            Powered by Tumbass
          </span>
        </span>
        {invoiceNumber ? (
          <span className="rounded-full bg-primary-soft px-3 py-2 text-[11px] font-bold">
            {invoiceNumber}
          </span>
        ) : null}
      </div>
    </header>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block text-[10px] font-semibold text-muted-foreground uppercase">
        {label}
      </span>
      <span className="mt-1 block font-bold">{value}</span>
    </span>
  )
}

function MoneyRow({
  label,
  value,
  strong = false,
}: {
  label: string
  value: number
  strong?: boolean
}) {
  return (
    <div
      className={`flex justify-between gap-3 ${strong ? 'text-[14px] font-bold' : ''}`}
    >
      <span>{label}</span>
      <span>{rupiah.format(value)}</span>
    </div>
  )
}

function paymentLabel(method: PublicOrder['paymentMethod']) {
  return method === 'cash' ? 'Tunai' : 'QRIS'
}

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function rejectionCopy(code: string | null) {
  const labels: Record<string, string> = {
    unreadable: 'Bukti tidak dapat dibaca.',
    amount_mismatch: 'Nominal pada bukti tidak sesuai.',
    wrong_recipient: 'Tujuan pembayaran tidak sesuai.',
    duplicate: 'Bukti ini sudah pernah digunakan.',
    other: 'Bukti belum dapat diterima.',
  }
  return code
    ? (labels[code] ?? 'Bukti belum dapat diterima.')
    : 'Bukti belum dapat diterima.'
}

function PublicTrackingPage({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">{children}</div>
  )
}

function TrackingLoading() {
  return (
    <PublicTrackingPage>
      <TrackingHeader />
      <main className="mx-auto max-w-4xl px-4 py-5 md:px-6 md:py-8">
        <Skeleton className="h-56 rounded-[var(--radius-2xl)]" />
        <Skeleton className="mt-5 h-72 rounded-[var(--radius-2xl)]" />
      </main>
    </PublicTrackingPage>
  )
}
