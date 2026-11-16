import { useState } from 'react'
import { Banknote, Clock3, LockKeyhole } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Modal } from '#/components/ui/modal'
import { MoneyInput } from '#/components/ui/money-input'
import type { CashierShift } from '#/lib/api/cashier-operations'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function CashierShiftPanel({
  shift,
  loading,
  error,
  mutating,
  onOpen,
  onClose,
  onRetry,
}: {
  shift: CashierShift | null | undefined
  loading: boolean
  error: boolean
  mutating: boolean
  onOpen: (openingCash: number) => void
  onClose: (countedCash: number) => void
  onRetry: () => void
}) {
  const [mode, setMode] = useState<'open' | 'close' | null>(null)
  const [amount, setAmount] = useState(0)
  const submit = () => {
    if (mode === 'open') onOpen(amount)
    if (mode === 'close') onClose(amount)
  }
  const openModal = (next: 'open' | 'close') => {
    setAmount(next === 'close' ? (shift?.expectedCash ?? 0) : 0)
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
          <Button loading={mutating} onClick={submit}>
            {mode === 'close' ? 'Simpan hitungan dan tutup' : 'Mulai shift'}
          </Button>
        }
      >
        <div>
          <p className="mb-2 text-[11px] font-semibold text-muted-foreground">
            {mode === 'close' ? 'Kas terhitung' : 'Kas awal'}
          </p>
          <MoneyInput value={amount} onChange={setAmount} />
          {mode === 'close' ? (
            <p className="mt-3 text-[12px] text-muted-foreground">
              Selisih: {rupiah.format(amount - (shift?.expectedCash ?? 0))}
            </p>
          ) : null}
        </div>
      </Modal>
    </>
  )
}
