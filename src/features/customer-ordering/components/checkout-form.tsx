import type { ReactNode } from 'react'
import { Controller, useWatch } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import { Banknote, QrCode } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { InputField } from '#/components/ui/input'
import { rupiah } from '../customer-format'
import type { CheckoutValues } from '../customer-ordering.schema'

type CheckoutFormProps = {
  form: UseFormReturn<CheckoutValues>
  qrisEnabled: boolean
  error: string | null
  submitting: boolean
  disabled: boolean
  grandTotal: number
  onSubmit: () => void
}

/**
 * Controlled fields because the sidebar and the mobile drawer render this
 * form at the same time. No `<form>` element: Enter on the phone keyboard
 * must not place the order before a payment method is chosen.
 */
export function CheckoutForm({
  form,
  qrisEnabled,
  error,
  submitting,
  disabled,
  grandTotal,
  onSubmit,
}: CheckoutFormProps) {
  const paymentMethod = useWatch({
    control: form.control,
    name: 'paymentMethod',
  })
  return (
    <>
      <div className="mt-5 grid gap-3">
        <Controller
          control={form.control}
          name="customerName"
          render={({ field, fieldState }) => (
            <InputField
              id="customer-name"
              label="Nama (opsional)"
              placeholder="Nama pemesan"
              error={fieldState.error?.message}
              {...field}
            />
          )}
        />
        <Controller
          control={form.control}
          name="customerPhone"
          render={({ field, fieldState }) => (
            <InputField
              id="customer-phone"
              label="Nomor telepon"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0812 3456 7890"
              helperText="Dipakai staf bila perlu menghubungi Anda."
              error={fieldState.error?.message}
              {...field}
            />
          )}
        />
      </div>

      <Controller
        control={form.control}
        name="paymentMethod"
        render={({ field }) => (
          <fieldset className="mt-5">
            <legend className="text-[13px] font-bold">Metode pembayaran</legend>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <PaymentButton
                selected={field.value === 'cash'}
                icon={<Banknote />}
                label="Tunai"
                description="Bayar ke kasir"
                onClick={() => field.onChange('cash')}
              />
              <PaymentButton
                selected={field.value === 'qris'}
                disabled={!qrisEnabled}
                icon={<QrCode />}
                label="QRIS"
                description={
                  qrisEnabled ? 'Scan lalu unggah bukti' : 'Belum tersedia'
                }
                onClick={() => field.onChange('qris')}
              />
            </div>
          </fieldset>
        )}
      />

      <Alert className="mt-4" variant="info">
        <AlertTitle>
          {paymentMethod === 'cash'
            ? 'Bayar ke kasir'
            : 'Lanjutkan pembayaran QRIS'}
        </AlertTitle>
        <AlertDescription>
          {paymentMethod === 'cash'
            ? 'Setelah pesanan dibuat, tunjukkan nomor pesanan kepada kasir.'
            : 'QR restoran dan unggah bukti tersedia setelah pesanan dibuat.'}
        </AlertDescription>
      </Alert>

      {error ? (
        <Alert className="mt-4" variant="danger">
          <AlertTitle>Pesanan belum terkirim</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        className="mt-5 w-full"
        loading={submitting}
        disabled={disabled}
        onClick={onSubmit}
      >
        Buat pesanan · {rupiah.format(grandTotal)}
      </Button>
    </>
  )
}

type PaymentButtonProps = {
  selected: boolean
  disabled?: boolean
  icon: ReactNode
  label: string
  description: string
  onClick: () => void
}

function PaymentButton({
  selected,
  disabled,
  icon,
  label,
  description,
  onClick,
}: PaymentButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-2xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
        selected
          ? 'border-secondary bg-secondary-soft'
          : 'border-border bg-card'
      }`}
      onClick={onClick}
    >
      <span className="text-primary [&_svg]:size-5">{icon}</span>
      <span className="mt-2 block text-[12px] font-bold">{label}</span>
      <span className="block text-[10px] text-muted-foreground">
        {description}
      </span>
    </button>
  )
}
