import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Banknote,
  CheckCircle2,
  Clock3,
  Leaf,
  QrCode,
  RefreshCw,
  Utensils,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import {
  isOrderActive,
  usePublicOrder,
  usePublicOrderRealtime,
  useSubmitPaymentProof,
} from '#/hooks/use-public-ordering'
import type { PublicOrder } from '#/lib/api/public-ordering'
import { apiErrorMessage } from '#/lib/api/errors'
import { OrderReviewCta } from '#/features/reviews/components/order-review-cta'
import { MidtransQrisPayment } from './components/midtrans-qris-payment'
import { QrisPayment } from './components/qris-payment'
import { rupiah } from './customer-format'

type OrderTrackingPageProps = { orderToken: string }

export function OrderTrackingPage({ orderToken }: OrderTrackingPageProps) {
  const [polling, setPolling] = useState(true)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const expiryRefetched = useRef<string | null>(null)
  const order = usePublicOrder(orderToken, polling)
  const active = isOrderActive(order.data)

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
    if (!active) setPolling(false)
  }, [active])
  usePublicOrderRealtime(orderToken, active, (live) => setPolling(!live))

  const proof = useSubmitPaymentProof(orderToken)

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
  const showMidtransQris =
    value.payment.qrisMode === 'midtrans' &&
    value.paymentStatus === 'pending_payment'
  const showManualQris =
    value.payment.qrisMode === 'manual_proof' &&
    ['pending_proof', 'pending_verification', 'rejected'].includes(
      value.paymentStatus,
    )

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

          {showMidtransQris ? <MidtransQrisPayment order={value} /> : null}

          {showManualQris ? (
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

          <OrderReviewCta
            orderToken={orderToken}
            isPaid={value.paymentStatus === 'paid'}
          />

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
              {value.payment.customerFeeAmount > 0 ? (
                <MoneyRow
                  label="Biaya layanan QRIS (0,7%)"
                  value={value.payment.customerFeeAmount}
                />
              ) : null}
              <div className="border-t border-border pt-3">
                <MoneyRow
                  label="Total"
                  value={value.payment.chargedAmount}
                  strong
                />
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
          <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            <span>Powered by</span>
            <img
              src="/logo/logo_color_transparent.png"
              alt="Tumbass"
              className="h-3 w-auto"
            />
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

type MoneyRowProps = { label: string; value: number; strong?: boolean }

function MoneyRow({ label, value, strong = false }: MoneyRowProps) {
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
