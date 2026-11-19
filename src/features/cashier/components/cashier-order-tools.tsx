import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Printer, QrCode, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { useCashierCatalog } from '#/hooks/use-cashier-operations'
import { useConfirmManualQris } from '#/hooks/use-cashier-orders'
import type { CashierOrderDetail } from '#/lib/api/cashier-orders'
import type { PublicCatalog } from '#/lib/api/public-ordering'
import { apiErrorMessage } from '#/lib/api/errors'
import { manualQrisSchema } from '../cashier.schema'
import type { ManualQrisValues } from '../cashier.schema'
import { AdditionalOrderModal } from './additional-order-modal'
import { VoidOrderModal } from './void-order-modal'

type CashierOrderToolsProps = {
  tenantId: string
  order: CashierOrderDetail
  shiftOpen: boolean
}

export function CashierOrderTools({
  tenantId,
  order,
  shiftOpen,
}: CashierOrderToolsProps) {
  const [additionalOpen, setAdditionalOpen] = useState(false)
  const [voidOpen, setVoidOpen] = useState(false)
  const catalog = useCashierCatalog(
    tenantId,
    additionalOpen ||
      (order.source === 'cashier' && order.paymentMethod === 'qris'),
  )
  const canPrint = ['paid', 'processing', 'ready', 'delivered'].includes(
    order.status,
  )
  const canAdd = ['pending_payment', 'paid', 'processing', 'ready'].includes(
    order.status,
  )
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {canAdd ? (
          <Button
            variant="outline"
            disabled={!shiftOpen}
            onClick={() => setAdditionalOpen(true)}
          >
            <Plus /> Tambah pesanan
          </Button>
        ) : null}
        {order.status === 'pending_payment' ? (
          <Button
            variant="destructive"
            disabled={!shiftOpen}
            onClick={() => setVoidOpen(true)}
          >
            <ShieldAlert /> Batalkan
          </Button>
        ) : null}
        {canPrint ? (
          <Button
            variant="outline"
            onClick={() => window.open(`/receipt/${order.id}`, '_blank')}
          >
            <Printer /> Cetak struk
          </Button>
        ) : null}
      </div>

      {order.source === 'cashier' &&
      order.paymentMethod === 'qris' &&
      order.paymentStatus === 'pending_payment' ? (
        <ManualQrisPanel
          tenantId={tenantId}
          orderId={order.id}
          qris={catalog.data?.qris}
          shiftOpen={shiftOpen}
        />
      ) : null}

      {!shiftOpen && (canAdd || order.status === 'pending_payment') ? (
        <p className="text-[11px] font-medium text-warning-foreground">
          Buka shift untuk pembayaran, pembatalan, atau pesanan tambahan.
        </p>
      ) : null}

      <VoidOrderModal
        tenantId={tenantId}
        orderId={order.id}
        open={voidOpen}
        onOpenChange={setVoidOpen}
      />
      <AdditionalOrderModal
        tenantId={tenantId}
        order={order}
        catalog={catalog}
        open={additionalOpen}
        onOpenChange={setAdditionalOpen}
      />
    </>
  )
}

type ManualQrisPanelProps = {
  tenantId: string
  orderId: string
  qris: PublicCatalog['qris'] | undefined
  shiftOpen: boolean
}

function ManualQrisPanel({
  tenantId,
  orderId,
  qris,
  shiftOpen,
}: ManualQrisPanelProps) {
  const confirm = useConfirmManualQris(tenantId)
  const form = useForm<ManualQrisValues>({
    resolver: zodResolver(manualQrisSchema),
    mode: 'onTouched',
    defaultValues: { externalReference: '', verified: false },
  })
  const { errors } = form.formState
  const submit = form.handleSubmit(({ externalReference }) =>
    confirm.mutate(
      { orderId, externalReference },
      {
        onSuccess: () => {
          form.setValue('verified', false)
          toast.success('Pembayaran QRIS dikonfirmasi.')
        },
        onError: (error) =>
          toast.error(apiErrorMessage(error, 'QRIS belum dapat dikonfirmasi.')),
      },
    ),
  )
  return (
    <form
      noValidate
      onSubmit={submit}
      className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4"
    >
      <h3 className="text-[13px] font-bold">Pembayaran QRIS di kasir</h3>
      {qris?.qrisUrl ? (
        <img
          src={qris.qrisUrl}
          alt="QRIS restoran"
          className="mx-auto max-h-52 rounded-xl border border-border bg-white object-contain p-2"
        />
      ) : (
        <p className="text-[11px] text-destructive">
          Instruksi QRIS belum tersedia. Muat ulang sebelum konfirmasi.
        </p>
      )}
      <InputField
        label="Referensi eksternal (opsional)"
        error={errors.externalReference?.message}
        {...form.register('externalReference')}
      />
      <div>
        <label className="flex items-start gap-2 text-[12px] leading-relaxed">
          <input
            type="checkbox"
            className="mt-0.5"
            aria-invalid={errors.verified ? true : undefined}
            {...form.register('verified')}
          />
          Saya sudah memverifikasi nominal dan penerima di aplikasi merchant.
        </label>
        {errors.verified ? (
          <p className="mt-1 text-[11px] font-medium text-destructive">
            {errors.verified.message}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={!shiftOpen || !qris}
        loading={confirm.isPending}
      >
        <QrCode /> Sudah diverifikasi di aplikasi merchant
      </Button>
    </form>
  )
}
