import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { InputField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { useVoidCashierOrder } from '#/hooks/use-cashier-orders'
import { apiErrorMessage } from '#/lib/api/errors'
import { voidOrderSchema } from '../cashier.schema'
import type { VoidOrderValues } from '../cashier.schema'

type VoidOrderModalProps = {
  tenantId: string
  orderId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function VoidOrderModal({
  tenantId,
  orderId,
  open,
  onOpenChange,
}: VoidOrderModalProps) {
  const voidOrder = useVoidCashierOrder(tenantId)
  const form = useForm<VoidOrderValues>({
    resolver: zodResolver(voidOrderSchema),
    mode: 'onTouched',
    defaultValues: { reason: '', ownerPin: '' },
  })
  const submit = form.handleSubmit((values) =>
    voidOrder.mutate(
      { orderId, ...values },
      {
        onSuccess: () => {
          onOpenChange(false)
          form.reset()
          toast.success('Pesanan berhasil dibatalkan.')
        },
        onError: (error) =>
          toast.error(
            apiErrorMessage(error, 'Pesanan belum dapat dibatalkan.'),
          ),
      },
    ),
  )
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Batalkan pesanan"
      description="Hanya pesanan yang belum dibayar. Persetujuan menggunakan PIN Owner aktif."
      icon={<ShieldAlert />}
      footer={
        <Button
          type="submit"
          form="void-order-form"
          variant="destructive"
          loading={voidOrder.isPending}
        >
          Batalkan pesanan
        </Button>
      }
    >
      <form
        id="void-order-form"
        noValidate
        onSubmit={submit}
        className="space-y-4"
      >
        <TextareaField
          label="Alasan"
          error={form.formState.errors.reason?.message}
          {...form.register('reason')}
        />
        <Controller
          control={form.control}
          name="ownerPin"
          render={({ field, fieldState }) => (
            <InputField
              label="PIN Owner"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              error={fieldState.error?.message}
              {...field}
              onChange={(event) =>
                field.onChange(
                  event.target.value.replace(/\D/g, '').slice(0, 4),
                )
              }
            />
          )}
        />
      </form>
    </Modal>
  )
}
