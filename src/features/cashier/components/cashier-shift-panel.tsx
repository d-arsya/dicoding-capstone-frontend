import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Banknote, Clock3, LockKeyhole } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Modal } from '#/components/ui/modal'
import { MoneyInput } from '#/components/ui/money-input'
import { useCloseShift, useOpenShift } from '#/hooks/use-cashier-operations'
import type { CashierShift } from '#/lib/api/cashier-operations'
import { apiErrorMessage } from '#/lib/api/errors'
import { rupiah } from '../cashier-format'
import { shiftCashSchema } from '../cashier.schema'
import type { ShiftCashValues } from '../cashier.schema'

type CashierShiftPanelProps = {
  tenantId: string
  shift: CashierShift | null | undefined
  loading: boolean
  error: boolean
  onRetry: () => void
}

export function CashierShiftPanel({
  tenantId,
  shift,
  loading,
  error,
  onRetry,
}: CashierShiftPanelProps) {
  const [mode, setMode] = useState<'open' | 'close' | null>(null)
  const openShift = useOpenShift(tenantId)
  const closeShift = useCloseShift(tenantId)
  const form = useForm<ShiftCashValues>({
    resolver: zodResolver(shiftCashSchema),
    mode: 'onTouched',
    defaultValues: { amount: 0 },
  })
  const amount = form.watch('amount')
  const feedback = (message: string) => ({
    onSuccess: () => {
      setMode(null)
      toast.success(message)
    },
    onError: (mutationError: Error) =>
      toast.error(
        apiErrorMessage(mutationError, 'Shift belum dapat disimpan.'),
      ),
  })
  const submit = form.handleSubmit((values) => {
    if (mode === 'open')
      openShift.mutate(values.amount, feedback('Shift dibuka.'))
    if (mode === 'close' && shift)
      closeShift.mutate(
        { shiftId: shift.id, countedCash: values.amount },
        feedback('Shift ditutup.'),
      )
  })
  const openModal = (next: 'open' | 'close') => {
    form.reset({ amount: next === 'close' ? (shift?.expectedCash ?? 0) : 0 })
    setMode(next)
  }
  if (error) {
    return (
      <Card className="flex flex-col gap-3 border-destructive/30 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-bold">
            Status shift belum dapat dimuat
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Muat ulang sebelum melakukan transaksi keuangan.
          </p>
        </div>
        <Button variant="outline" onClick={onRetry}>
          Coba lagi
        </Button>
      </Card>
    )
  }
  return (
    <>
      <Card className="flex flex-col gap-4 border-primary/15 bg-primary-soft p-4 shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {shift ? <Clock3 /> : <LockKeyhole />}
          </span>
          <div>
            <p className="text-[13px] font-bold">
              {loading
                ? 'Memeriksa shift…'
                : shift
                  ? `Shift aktif · ${shift.openedBy.displayName}`
                  : 'Belum ada shift aktif'}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {shift
                ? `${shift.transactionCount} transaksi · Tunai ${rupiah.format(shift.cashSales)} · QRIS ${rupiah.format(shift.qrisSales)}`
                : 'Buka shift untuk menerima pembayaran, membatalkan, atau menambah pesanan.'}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant={shift ? 'outline' : 'primary'}
          disabled={loading}
          onClick={() => openModal(shift ? 'close' : 'open')}
        >
          <Banknote /> {shift ? 'Tutup shift' : 'Buka shift'}
        </Button>
      </Card>
      <Modal
        open={mode !== null}
        onOpenChange={(open) => !open && setMode(null)}
        title={mode === 'close' ? 'Tutup shift' : 'Buka shift'}
        description={
          mode === 'close'
            ? `Kas yang diharapkan ${rupiah.format(shift?.expectedCash ?? 0)}. Pesanan aktif tetap dapat diteruskan ke shift berikutnya.`
            : 'Masukkan kas awal di laci, termasuk nol jika tidak ada modal awal.'
        }
        footer={
          <Button
            type="submit"
            form="cashier-shift-form"
            loading={openShift.isPending || closeShift.isPending}
          >
            {mode === 'close' ? 'Simpan hitungan dan tutup' : 'Mulai shift'}
          </Button>
        }
      >
        <form id="cashier-shift-form" noValidate onSubmit={submit}>
          <label
            htmlFor="cashier-shift-amount"
            className="mb-2 block text-[11px] font-semibold text-muted-foreground"
          >
            {mode === 'close' ? 'Kas terhitung' : 'Kas awal'}
          </label>
          <Controller
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <>
                <MoneyInput
                  id="cashier-shift-amount"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={Boolean(fieldState.error)}
                />
                {fieldState.error ? (
                  <p className="mt-1.5 text-[11px] font-medium text-destructive">
                    {fieldState.error.message}
                  </p>
                ) : null}
              </>
            )}
          />
          {mode === 'close' ? (
            <p className="mt-3 text-[12px] text-muted-foreground">
              Selisih: {rupiah.format(amount - (shift?.expectedCash ?? 0))}
            </p>
          ) : null}
        </form>
      </Modal>
    </>
  )
}
