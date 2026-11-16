import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Centrifuge } from 'centrifuge'
import {
  Banknote,
  CheckCircle2,
  Eye,
  QrCode,
  RefreshCw,
  Utensils,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { TextareaField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import { CashierShiftPanel } from './cashier-shift-panel'
import { CashierOrderTools } from './cashier-order-tools'
import {
  accessPaymentProof,
  acceptPaymentProof,
  cashierOrderError,
  cashierOrderKeys,
  confirmCashPayment,
  getCashierOrder,
  getStaffRealtimeCredentials,
  listCashierOrders,
  rejectPaymentProof,
  transitionOrder,
} from '#/lib/api/cashier-orders'
import {
  cashierOperationKeys,
  clearOperationKey,
  closeShift,
  getCurrentShift,
  openShift,
  stableOperationKey,
} from '#/lib/api/cashier-operations'
import type {
  CashierOrder,
  CashierOrderDetail,
  ProofRejectInput,
  TransitionInput,
} from '#/lib/api/cashier-orders'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const queues = [
  { value: 'payment', label: 'Menunggu pembayaran' },
  { value: 'fulfillment', label: 'Sedang diproses' },
  { value: 'active', label: 'Semua aktif' },
] as const

type Queue = (typeof queues)[number]['value']

export function CashierOrdersPage({
  tenantId,
  tenantName,
  displayName,
}: {
  tenantId: string
  tenantName: string
  displayName: string
}) {
  const queryClient = useQueryClient()
  const [queue, setQueue] = useState<Queue>('active')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const shift = useQuery({
    queryKey: cashierOperationKeys.shift(tenantId),
    queryFn: getCurrentShift,
    refetchInterval: 10_000,
    retry: 1,
  })
  const orders = useQuery({
    queryKey: cashierOrderKeys.list(tenantId, { queue, page: 1, limit: 50 }),
    queryFn: () => listCashierOrders({ queue, page: 1, limit: 50 }),
    refetchInterval: 10_000,
    retry: 1,
  })
  const activeOrderId =
    selectedId && orders.data?.items.some((order) => order.id === selectedId)
      ? selectedId
      : (orders.data?.items[0]?.id ?? null)
  const selected = useQuery({
    queryKey: cashierOrderKeys.detail(tenantId, activeOrderId ?? ''),
    queryFn: () => getCashierOrder(activeOrderId!),
    enabled: Boolean(activeOrderId),
    retry: 1,
  })
  useEffect(() => {
    let disposed = false
    let client: Centrifuge | null = null
    async function connect() {
      try {
        const credentials = await getStaffRealtimeCredentials()
        const subscription = credentials.subscriptions.at(0)
        if (!subscription || disposed) return
        client = new Centrifuge(credentials.url, {
          token: credentials.connectionToken,
          getToken: async () =>
            (await getStaffRealtimeCredentials()).connectionToken,
        })
        const channel = client.newSubscription(subscription.channel, {
          token: subscription.token,
          getToken: async () => {
            const fresh = await getStaffRealtimeCredentials()
            return (
              fresh.subscriptions.find(
                (candidate) => candidate.channel === subscription.channel,
              )?.token ?? ''
            )
          },
        })
        channel.on('publication', () => {
          void queryClient.invalidateQueries({
            queryKey: cashierOrderKeys.all(tenantId),
          })
          void queryClient.invalidateQueries({
            queryKey: cashierOperationKeys.shift(tenantId),
          })
        })
        channel.subscribe()
        client.connect()
      } catch {
        // Polling remains the fallback when realtime is unavailable.
      }
    }
    void connect()
    return () => {
      disposed = true
      client?.disconnect()
    }
  }, [queryClient, tenantId])
  const action = useMutation({
    mutationFn: async (input: CashierAction) => {
      if (input.type === 'cash') {
        return confirmCashPayment(input.orderId, input.idempotencyKey)
      }
      if (input.type === 'accept') {
        return acceptPaymentProof(
          input.orderId,
          input.attemptId,
          { externalVerificationConfirmed: true },
          input.idempotencyKey,
        )
      }
      if (input.type === 'reject') {
        return rejectPaymentProof(
          input.orderId,
          input.attemptId,
          input.payload,
          input.idempotencyKey,
        )
      }
      return transitionOrder(
        input.orderId,
        { status: input.status },
        input.idempotencyKey,
      )
    },
    onSuccess: (_data, input) => {
      clearOperationKey(actionStorageKey(input))
      toast.success('Perubahan pesanan tersimpan.')
      void queryClient.invalidateQueries({
        queryKey: cashierOrderKeys.all(tenantId),
      })
      void queryClient.invalidateQueries({
        queryKey: cashierOperationKeys.shift(tenantId),
      })
    },
    onError: (error) => {
      toast.error(cashierOrderError(error, 'Perubahan belum tersimpan.'))
    },
  })
  const shiftAction = useMutation({
    mutationFn: (
      input:
        | { type: 'open'; amount: number }
        | { type: 'close'; amount: number; shiftId: string },
    ) =>
      input.type === 'open'
        ? openShift(
            input.amount,
            stableOperationKey(`shift-open:${input.amount}`),
          )
        : closeShift(
            input.shiftId,
            input.amount,
            stableOperationKey(`shift-close:${input.shiftId}:${input.amount}`),
          ),
    onSuccess: (_data, input) => {
      clearOperationKey(
        input.type === 'open'
          ? `shift-open:${input.amount}`
          : `shift-close:${input.shiftId}:${input.amount}`,
      )
      toast.success(input.type === 'open' ? 'Shift dibuka.' : 'Shift ditutup.')
      void queryClient.invalidateQueries({
        queryKey: cashierOperationKeys.shift(tenantId),
      })
    },
    onError: (error) =>
      toast.error(cashierOrderError(error, 'Shift belum dapat disimpan.')),
  })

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

      <CashierShiftPanel
        shift={shift.data}
        loading={shift.isPending}
        error={shift.isError}
        mutating={shiftAction.isPending}
        onRetry={() => void shift.refetch()}
        onOpen={(amount) => shiftAction.mutate({ type: 'open', amount })}
        onClose={(amount) => {
          if (shift.data)
            shiftAction.mutate({
              type: 'close',
              amount,
              shiftId: shift.data.id,
            })
        }}
      />

      {orders.isPending ? <QueueLoading /> : null}
      {orders.isError ? (
        <FeedbackState
          variant="error"
          title="Antrean belum dapat dimuat"
          description={cashierOrderError(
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
            actionPending={action.isPending}
            tenantId={tenantId}
            shiftOpen={!shift.isError && Boolean(shift.data)}
            onRetry={() => void selected.refetch()}
            onAction={(input) => action.mutate(input)}
            onChanged={() => {
              void queryClient.invalidateQueries({
                queryKey: cashierOrderKeys.all(tenantId),
              })
              void queryClient.invalidateQueries({
                queryKey: cashierOperationKeys.shift(tenantId),
              })
            }}
          />
        </div>
      ) : null}
    </section>
  )
}

type CashierAction =
  | { type: 'cash'; orderId: string; idempotencyKey: string }
  | {
      type: 'accept'
      orderId: string
      attemptId: string
      idempotencyKey: string
    }
  | {
      type: 'reject'
      orderId: string
      attemptId: string
      payload: ProofRejectInput
      idempotencyKey: string
    }
  | {
      type: 'transition'
      orderId: string
      status: TransitionInput['status']
      idempotencyKey: string
    }

function actionStorageKey(input: CashierAction) {
  if (input.type === 'accept')
    return `proof-accept:${input.orderId}:${input.attemptId}`
  if (input.type === 'reject')
    return `proof-reject:${input.orderId}:${input.attemptId}`
  return `${input.type}:${input.orderId}`
}

function QueueCard({
  order,
  selected,
  onSelect,
}: {
  order: CashierOrder
  selected: boolean
  onSelect: () => void
}) {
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

function OrderDetailPanel({
  order,
  loading,
  error,
  actionPending,
  tenantId,
  shiftOpen,
  onRetry,
  onAction,
  onChanged,
}: {
  order: CashierOrderDetail | undefined
  loading: boolean
  error: unknown
  actionPending: boolean
  tenantId: string
  shiftOpen: boolean
  onRetry: () => void
  onAction: (input: CashierAction) => void
  onChanged: () => void
}) {
  const [rejectionCode, setRejectionCode] =
    useState<ProofRejectInput['rejectionCode']>('unreadable')
  const [rejectionNote, setRejectionNote] = useState('')

  if (loading) return <DetailLoading />
  if (error) {
    return (
      <FeedbackState
        variant="error"
        title="Detail pesanan belum dapat dimuat"
        description={cashierOrderError(
          error,
          'Coba muat ulang detail pesanan.',
        )}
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
            order={order}
            attemptId={pendingProof.id}
            rejectionCode={rejectionCode}
            rejectionNote={rejectionNote}
            disabled={actionPending}
            settlementDisabled={!shiftOpen}
            onRejectionCodeChange={setRejectionCode}
            onRejectionNoteChange={setRejectionNote}
            onAction={onAction}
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
              onClick={() =>
                onAction({
                  type: 'cash',
                  orderId: order.id,
                  idempotencyKey: stableOperationKey(`cash:${order.id}`),
                })
              }
            >
              <CheckCircle2 /> Konfirmasi pembayaran tunai
            </Button>
          </ActionPanel>
        ) : null}

        <CashierOrderTools
          tenantId={tenantId}
          order={order}
          shiftOpen={shiftOpen}
          onChanged={onChanged}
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
                onAction({
                  type: 'transition',
                  orderId: order.id,
                  status: nextStatus,
                  idempotencyKey: crypto.randomUUID(),
                })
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

function PaymentProofReview({
  order,
  attemptId,
  rejectionCode,
  rejectionNote,
  disabled,
  settlementDisabled,
  onRejectionCodeChange,
  onRejectionNoteChange,
  onAction,
}: {
  order: CashierOrderDetail
  attemptId: string
  rejectionCode: ProofRejectInput['rejectionCode']
  rejectionNote: string
  disabled: boolean
  settlementDisabled: boolean
  onRejectionCodeChange: (value: ProofRejectInput['rejectionCode']) => void
  onRejectionNoteChange: (value: string) => void
  onAction: (input: CashierAction) => void
}) {
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [loadingProof, setLoadingProof] = useState(false)
  const viewProof = async () => {
    setLoadingProof(true)
    try {
      const result = await accessPaymentProof(order.id, attemptId)
      setProofUrl(result.url)
    } catch (error) {
      toast.error(
        cashierOrderError(error, 'Bukti pembayaran belum dapat dibuka.'),
      )
    } finally {
      setLoadingProof(false)
    }
  }
  return (
    <ActionPanel
      title="Review bukti QRIS"
      description="Periksa nominal dan penerima sebelum menerima bukti."
    >
      <Button
        variant="outline"
        className="w-full"
        loading={loadingProof}
        onClick={() => void viewProof()}
      >
        <Eye />{' '}
        {proofUrl ? 'Buka ulang bukti pembayaran' : 'Buka bukti pembayaran'}
      </Button>
      {proofUrl ? (
        <a
          href={proofUrl}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-xl border border-border bg-muted"
        >
          <img
            src={proofUrl}
            alt="Bukti pembayaran QRIS"
            className="max-h-64 w-full object-contain"
          />
        </a>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          loading={disabled}
          disabled={settlementDisabled}
          onClick={() =>
            onAction({
              type: 'accept',
              orderId: order.id,
              attemptId,
              idempotencyKey: stableOperationKey(
                `proof-accept:${order.id}:${attemptId}`,
              ),
            })
          }
        >
          <CheckCircle2 /> Terima bukti
        </Button>
        <Button
          variant="outline"
          loading={disabled}
          onClick={() =>
            onAction({
              type: 'reject',
              orderId: order.id,
              attemptId,
              payload: {
                rejectionCode,
                rejectionNote: rejectionNote || undefined,
              },
              idempotencyKey: stableOperationKey(
                `proof-reject:${order.id}:${attemptId}`,
              ),
            })
          }
        >
          <XCircle /> Tolak bukti
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[12px] font-semibold">
          Alasan penolakan
          <select
            className="mt-1 h-11 w-full rounded-xl border border-border bg-card px-3 text-[12px] font-normal"
            value={rejectionCode}
            onChange={(event) =>
              onRejectionCodeChange(
                event.target.value as ProofRejectInput['rejectionCode'],
              )
            }
          >
            <option value="unreadable">Tidak terbaca</option>
            <option value="amount_mismatch">Nominal tidak sesuai</option>
            <option value="wrong_recipient">Penerima salah</option>
            <option value="duplicate">Bukti duplikat</option>
            <option value="other">Lainnya</option>
          </select>
        </label>
        <TextareaField
          label="Catatan (opsional)"
          value={rejectionNote}
          onChange={(event) => onRejectionNoteChange(event.target.value)}
          placeholder="Jelaskan jika memilih alasan lainnya"
          maxLength={200}
        />
      </div>
    </ActionPanel>
  )
}

function ActionPanel({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
      <div>
        <h3 className="text-[13px] font-bold">{title}</h3>
        <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </div>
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

function StatusBadge({
  status,
  paymentStatus,
}: {
  status: CashierOrder['status']
  paymentStatus: CashierOrder['paymentStatus']
}) {
  const waiting =
    paymentStatus === 'pending_verification' || status === 'pending_payment'
  return (
    <Badge
      variant={
        status === 'voided' || status === 'expired'
          ? 'danger'
          : waiting
            ? 'warning'
            : status === 'delivered'
              ? 'success'
              : 'info'
      }
    >
      {waiting ? paymentLabel(paymentStatus) : statusLabel(status)}
    </Badge>
  )
}

function statusLabel(status: string) {
  return (
    {
      paid: 'diproses',
      processing: 'siap disajikan',
      ready: 'selesai',
      delivered: 'selesai',
      expired: 'Kedaluwarsa',
      voided: 'Dibatalkan',
    }[status] ?? status
  )
}

function paymentLabel(status: string) {
  return (
    {
      pending_payment: 'Menunggu pembayaran',
      pending_proof: 'Menunggu bukti',
      pending_verification: 'Review QRIS',
      rejected: 'Bukti ditolak',
      paid: 'Lunas',
      expired: 'Kedaluwarsa',
      voided: 'Dibatalkan',
    }[status] ?? status
  )
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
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

function DetailLoading() {
  return (
    <Card className="space-y-5 p-5 shadow-none">
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-40 w-full" />
    </Card>
  )
}
