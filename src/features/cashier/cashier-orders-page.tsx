import { useState } from 'react'
import { Banknote, QrCode, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import { useCurrentShift } from '#/hooks/use-cashier-operations'
import {
  useAcceptPaymentProof,
  useCashierOrder,
  useCashierOrders,
  useCashierRealtime,
  useConfirmCashPayment,
  useRejectPaymentProof,
  useTransitionOrder,
} from '#/hooks/use-cashier-orders'
import type { CashierOrder } from '#/lib/api/cashier-orders'
import { apiErrorMessage } from '#/lib/api/errors'
import { formatTime, rupiah } from './cashier-format'
import { CashierShiftPanel } from './components/cashier-shift-panel'
import { ComplaintAlerts } from './components/complaint-alerts'
import { OrderDetailPanel } from './components/order-detail-panel'
import { StatusBadge } from './components/status-badge'

const queues = [
  { value: 'payment', label: 'Menunggu pembayaran' },
  { value: 'fulfillment', label: 'Sedang diproses' },
  { value: 'active', label: 'Semua aktif' },
] as const

type Queue = (typeof queues)[number]['value']

const actionFeedback = {
  onSuccess: () => toast.success('Perubahan pesanan tersimpan.'),
  onError: (error: Error) =>
    toast.error(apiErrorMessage(error, 'Perubahan belum tersimpan.')),
}

type CashierOrdersPageProps = {
  tenantId: string
  tenantName: string
  displayName: string
}

export function CashierOrdersPage({
  tenantId,
  tenantName,
  displayName,
}: CashierOrdersPageProps) {
  const [queue, setQueue] = useState<Queue>('active')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const shift = useCurrentShift(tenantId)
  const orders = useCashierOrders(tenantId, { queue, page: 1, limit: 50 })
  const activeOrderId =
    selectedId && orders.data?.items.some((order) => order.id === selectedId)
      ? selectedId
      : (orders.data?.items[0]?.id ?? null)
  const selected = useCashierOrder(tenantId, activeOrderId)
  useCashierRealtime(tenantId)
  // Kept on the page so their toasts survive the detail panel unmounting.
  const confirmCash = useConfirmCashPayment(tenantId)
  const acceptProof = useAcceptPaymentProof(tenantId)
  const rejectProof = useRejectPaymentProof(tenantId)
  const transition = useTransitionOrder(tenantId)
  const actionPending =
    confirmCash.isPending ||
    acceptProof.isPending ||
    rejectProof.isPending ||
    transition.isPending

  return (
    <section className="space-y-5 py-2 sm:py-4">
      <header className="overflow-hidden rounded-3xl bg-primary text-primary-foreground shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-secondary uppercase">
              Operasional kasir
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Pesanan masuk
            </h1>
            <p className="mt-2 text-[12px] text-white/65">
              {tenantName} · {displayName}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/10 px-4 py-3 text-center">
              <span className="block text-2xl font-bold">
                {orders.data?.meta.total ?? 0}
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-white/65 uppercase">
                Dalam antrean
              </span>
            </div>
            <Button
              variant="secondary"
              loading={orders.isFetching}
              onClick={() => void orders.refetch()}
            >
              <RefreshCw /> Perbarui
            </Button>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto border-t border-white/10 bg-black/10 px-4 py-3 sm:px-6">
          {queues.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={queue === item.value}
              className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-semibold transition-colors ${
                queue === item.value
                  ? 'bg-secondary text-secondary-foreground'
                  : 'bg-white/8 text-white/70 hover:bg-white/15 hover:text-white'
              }`}
              onClick={() => {
                setQueue(item.value)
                setSelectedId(null)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <ComplaintAlerts tenantId={tenantId} />

      <CashierShiftPanel
        tenantId={tenantId}
        shift={shift.data}
        loading={shift.isPending}
        error={shift.isError}
        onRetry={() => void shift.refetch()}
      />

      {orders.isPending ? <QueueLoading /> : null}
      {orders.isError ? (
        <FeedbackState
          variant="error"
          title="Antrean belum dapat dimuat"
          description={apiErrorMessage(
            orders.error,
            'Periksa koneksi lalu coba lagi.',
          )}
          action={
            <Button variant="outline" onClick={() => void orders.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : null}
      {orders.data && orders.data.items.length === 0 ? (
        <FeedbackState
          title="Antrean sedang kosong"
          description="Pesanan baru akan muncul otomatis setiap beberapa detik."
        />
      ) : null}
      {orders.data && orders.data.items.length > 0 ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,0.9fr)_minmax(420px,1.1fr)]">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-soft)]">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h2 className="text-[14px] font-bold">Antrean pesanan</h2>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Diperbarui otomatis setiap 10 detik
                </p>
              </div>
              <Badge variant="info">{orders.data.items.length}</Badge>
            </div>
            <div className="max-h-[calc(100vh-19rem)] space-y-2 overflow-y-auto p-3">
              {orders.data.items.map((order) => (
                <QueueCard
                  key={order.id}
                  order={order}
                  selected={activeOrderId === order.id}
                  onSelect={() => setSelectedId(order.id)}
                />
              ))}
            </div>
          </div>
          <OrderDetailPanel
            order={selected.data}
            loading={selected.isPending}
            error={selected.isError ? selected.error : null}
            actionPending={actionPending}
            tenantId={tenantId}
            shiftOpen={!shift.isError && Boolean(shift.data)}
            onRetry={() => void selected.refetch()}
            onConfirmCash={(orderId) =>
              confirmCash.mutate(orderId, actionFeedback)
            }
            onAcceptProof={(input) => acceptProof.mutate(input, actionFeedback)}
            onRejectProof={(input) => rejectProof.mutate(input, actionFeedback)}
            onTransition={(input) => transition.mutate(input, actionFeedback)}
          />
        </div>
      ) : null}
    </section>
  )
}

type QueueCardProps = {
  order: CashierOrder
  selected: boolean
  onSelect: () => void
}

function QueueCard({ order, selected, onSelect }: QueueCardProps) {
  return (
    <button
      type="button"
      className={`w-full rounded-2xl border p-4 text-left transition-all ${selected ? 'border-primary bg-primary-soft shadow-sm ring-2 ring-primary/10' : 'border-transparent bg-muted/35 hover:border-border hover:bg-muted/60'}`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-[12px] font-bold text-primary shadow-xs">
              {order.tableCode}
            </span>
            <span>
              <span className="block text-[13px] font-bold">
                {order.invoiceNumber}
              </span>
              <span className="mt-0.5 block text-[10px] text-muted-foreground">
                {order.tableName} · {order.itemCount} item
              </span>
            </span>
          </div>
        </div>
        <StatusBadge
          status={order.status}
          paymentStatus={order.paymentStatus}
        />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3 border-t border-border/70 pt-3">
        <span className="text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            {order.paymentMethod === 'qris' ? <QrCode /> : <Banknote />}
            {order.paymentMethod === 'qris' ? 'QRIS' : 'Tunai'}
          </span>
          <span className="mt-1 block">
            Masuk {formatTime(order.createdAt)}
          </span>
        </span>
        <span className="text-[15px] font-bold text-primary">
          {rupiah.format(order.grandTotal)}
        </span>
      </div>
    </button>
  )
}

function QueueLoading() {
  return (
    <div className="grid gap-3">
      {[1, 2, 3].map((item) => (
        <Card key={item} className="space-y-4 p-4 shadow-none">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
        </Card>
      ))}
    </div>
  )
}
