import { Banknote, CheckCircle2, Utensils } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { Skeleton } from '#/components/ui/skeleton'
import type {
  CashierOrderDetail,
  ProofRejectInput,
  TransitionInput,
} from '#/lib/api/cashier-orders'
import { apiErrorMessage } from '#/lib/api/errors'
import { rupiah, statusLabel } from '../cashier-format'
import { ActionPanel } from './action-panel'
import { CashierOrderTools } from './cashier-order-tools'
import { PaymentProofReview } from './payment-proof-review'
import { StatusBadge } from './status-badge'

type ProofAttempt = { orderId: string; attemptId: string }

type OrderDetailPanelProps = {
  order: CashierOrderDetail | undefined
  loading: boolean
  error: unknown
  actionPending: boolean
  tenantId: string
  shiftOpen: boolean
  onRetry: () => void
  onConfirmCash: (orderId: string) => void
  onAcceptProof: (input: ProofAttempt) => void
  onRejectProof: (input: ProofAttempt & { payload: ProofRejectInput }) => void
  onTransition: (input: {
    orderId: string
    status: TransitionInput['status']
  }) => void
}

export function OrderDetailPanel({
  order,
  loading,
  error,
  actionPending,
  tenantId,
  shiftOpen,
  onRetry,
  onConfirmCash,
  onAcceptProof,
  onRejectProof,
  onTransition,
}: OrderDetailPanelProps) {
  if (loading) return <DetailLoading />
  if (error) {
    return (
      <FeedbackState
        variant="error"
        title="Detail pesanan belum dapat dimuat"
        description={apiErrorMessage(error, 'Coba muat ulang detail pesanan.')}
        action={
          <Button variant="outline" onClick={onRetry}>
            Coba lagi
          </Button>
        }
      />
    )
  }
  if (!order) {
    return (
      <Card className="flex min-h-64 items-center justify-center p-6 text-center shadow-none">
        <div>
          <Utensils className="mx-auto size-7 text-muted-foreground" />
          <p className="mt-3 text-[13px] font-semibold">Pilih pesanan</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Detail dan aksi kasir akan tampil di sini.
          </p>
        </div>
      </Card>
    )
  }

  const pendingProof = order.proofAttempts.find(
    (attempt) => attempt.status === 'pending_verification',
  )
  const canTransition =
    order.status === 'paid' ||
    order.status === 'processing' ||
    order.status === 'ready'
  const nextStatus: TransitionInput['status'] =
    order.status === 'paid'
      ? 'processing'
      : order.status === 'processing'
        ? 'ready'
        : 'delivered'

  return (
    <Card className="h-fit overflow-hidden shadow-[var(--shadow-soft)] lg:sticky lg:top-5">
      <div className="border-b border-border bg-primary-soft p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] text-primary uppercase">
              Detail pesanan
            </p>
            <h2 className="mt-1 text-xl font-bold">{order.invoiceNumber}</h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {order.tableName} · {order.tableCode}
            </p>
          </div>
          <StatusBadge
            status={order.status}
            paymentStatus={order.paymentStatus}
          />
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <Fact label="Pelanggan" value={order.customerName || 'Tanpa nama'} />
          <Fact label="Telepon" value={order.customerPhone} />
          <Fact
            label="Pembayaran"
            value={order.paymentMethod === 'qris' ? 'QRIS' : 'Tunai'}
          />
          <Fact label="Total" value={rupiah.format(order.grandTotal)} />
        </div>

        <div className="divide-y divide-border rounded-2xl border border-border">
          {order.items.map((item) => (
            <div key={item.id} className="p-3">
              <div className="flex justify-between gap-3 text-[13px]">
                <span className="font-semibold">
                  {item.quantity}× {item.menuName}
                </span>
                <span className="font-bold">
                  {rupiah.format(item.lineTotal)}
                </span>
              </div>
              {item.options.length > 0 ? (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {item.options.map((option) => option.choiceName).join(' · ')}
                </p>
              ) : null}
              {item.note ? (
                <p className="mt-1 text-[11px] text-warning-foreground">
                  Catatan: {item.note}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        {order.paymentMethod === 'qris' && pendingProof ? (
          <PaymentProofReview
            key={pendingProof.id}
            orderId={order.id}
            attemptId={pendingProof.id}
            pending={actionPending}
            settlementDisabled={!shiftOpen}
            onAccept={() =>
              onAcceptProof({ orderId: order.id, attemptId: pendingProof.id })
            }
            onReject={(payload) =>
              onRejectProof({
                orderId: order.id,
                attemptId: pendingProof.id,
                payload,
              })
            }
          />
        ) : null}

        {order.paymentMethod === 'cash' &&
        order.paymentStatus === 'pending_payment' ? (
          <ActionPanel
            title="Pembayaran tunai"
            description="Pastikan customer sudah membayar ke kasir sebelum mengonfirmasi."
          >
            <Button
              className="w-full"
              loading={actionPending}
              disabled={!shiftOpen}
              onClick={() => onConfirmCash(order.id)}
            >
              <CheckCircle2 /> Konfirmasi pembayaran tunai
            </Button>
          </ActionPanel>
        ) : null}

        {order.paymentMethod === 'qris' &&
        order.paymentStatus === 'pending_payment' &&
        !pendingProof ? (
          <ActionPanel
            title="Menunggu QRIS otomatis (Midtrans)"
            description="Pelanggan membayar via QRIS Midtrans. Jika pelanggan ingin beralih bayar tunai di kasir, Anda dapat mengonfirmasinya di sini."
          >
            <Button
              className="w-full"
              variant="outline"
              loading={actionPending}
              disabled={!shiftOpen}
              onClick={() => onConfirmCash(order.id)}
            >
              <Banknote className="size-4" /> Beralih &amp; Konfirmasi Bayar
              Tunai
            </Button>
          </ActionPanel>
        ) : null}

        <CashierOrderTools
          key={order.id}
          tenantId={tenantId}
          order={order}
          shiftOpen={shiftOpen}
        />

        {canTransition ? (
          <ActionPanel
            title="Proses pesanan"
            description={`Aksi berikutnya: ${statusLabel(nextStatus)}.`}
          >
            <Button
              className="w-full"
              loading={actionPending}
              onClick={() =>
                onTransition({ orderId: order.id, status: nextStatus })
              }
            >
              <Utensils /> Tandai {statusLabel(nextStatus)}
            </Button>
          </ActionPanel>
        ) : null}
      </div>
    </Card>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-[12px] font-semibold">{value}</p>
    </div>
  )
}

function DetailLoading() {
  return (
    <Card className="space-y-5 p-5 shadow-none">
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-40 w-full" />
    </Card>
  )
}
