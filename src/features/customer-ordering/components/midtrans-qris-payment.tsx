import { QRCodeSVG } from 'qrcode.react'
import {
  Banknote,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  QrCode,
  Sparkles,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Card } from '#/components/ui/card'
import type { PublicOrder } from '#/lib/api/public-ordering'
import { rupiah } from '../customer-format'

type MidtransQrisPaymentProps = {
  order: PublicOrder
}

export function MidtransQrisPayment({ order }: MidtransQrisPaymentProps) {
  const isPaid = order.paymentStatus === 'paid'
  const isExpired =
    order.status === 'expired' || order.paymentStatus === 'expired'
  const qrString = order.qris?.payload
  const totalToPay = order.grandTotal + (order.qris?.mdrFee ?? 0)

  return (
    <Card className="p-5 shadow-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <QrCode aria-hidden="true" className="size-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-bold">QRIS Dinamis</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary-soft px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                <Sparkles className="size-3 text-warning" /> Otomatis
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Total bayar: {rupiah.format(totalToPay)}
            </p>
          </div>
        </div>

        {!isPaid && !isExpired ? (
          <span className="flex items-center gap-1.5 rounded-full bg-warning/10 px-3 py-1 text-[11px] font-medium text-warning">
            <LoaderCircle className="size-3.5 animate-spin" />
            Menunggu pembayaran
          </span>
        ) : null}
      </div>

      {isPaid ? (
        <Alert className="mt-5" variant="success">
          <CheckCircle2 />
          <AlertTitle>Pembayaran Berhasil Terverifikasi</AlertTitle>
          <AlertDescription>
            Midtrans telah mengonfirmasi pembayaran Anda. Pesanan sedang
            diteruskan ke dapur.
          </AlertDescription>
        </Alert>
      ) : isExpired ? (
        <Alert className="mt-5" variant="danger">
          <Clock3 />
          <AlertTitle>Waktu Pembayaran Berakhir</AlertTitle>
          <AlertDescription>
            Batas waktu pembayaran pesanan ini telah habis. Silakan buat pesanan
            baru.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="mt-6 flex flex-col items-center">
            {qrString ? (
              <div className="relative rounded-2xl border border-border bg-white p-4 shadow-sm">
                <QRCodeSVG
                  value={qrString}
                  size={220}
                  level="M"
                  marginSize={1}
                />
                <div className="mt-2 text-center text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  NMID: ID10200211...
                </div>
              </div>
            ) : order.qris?.qrisUrl ? (
              <img
                src={order.qris.qrisUrl}
                alt="QRIS Midtrans"
                className="mx-auto aspect-square w-56 rounded-2xl border border-border bg-white p-3 shadow-sm"
              />
            ) : (
              <div className="grid size-56 place-items-center rounded-2xl border border-dashed border-border bg-muted">
                <p className="text-[12px] text-muted-foreground">
                  Memuat QRIS...
                </p>
              </div>
            )}

            <div className="mt-4 text-center">
              <p className="text-[13px] font-bold text-foreground">
                Bayar tepat {rupiah.format(totalToPay)}
              </p>
              {order.qris?.mdrFee ? (
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Termasuk biaya layanan QRIS (0.7%):{' '}
                  {rupiah.format(order.qris.mdrFee)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-border/60 bg-muted/40 p-4">
            <h3 className="text-[12px] font-bold text-foreground">
              Cara Pembayaran:
            </h3>
            <ol className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-muted-foreground">
              <li>
                1. Buka GoPay, OVO, Dana, ShopeePay, atau Mobile Banking pilihan
                Anda.
              </li>
              <li>
                2. Pilih menu <strong>Scan / Bayar QR</strong> lalu arahkan ke
                QR di atas.
              </li>
              <li>3. Periksa nominal bayar dan konfirmasi transaksi.</li>
              <li>
                4. Halaman ini akan <strong>otomatis terverifikasi</strong>{' '}
                dalam hitungan detik tanpa perlu upload bukti.
              </li>
            </ol>
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-xl border border-info/20 bg-info/5 p-3 text-[12px] text-muted-foreground">
            <Banknote className="mt-0.5 size-4 shrink-0 text-info" />
            <div>
              <span className="font-semibold text-foreground">
                Mengalami kendala scan atau ingin bayar tunai?
              </span>{' '}
              Anda dapat langsung menuju ke kasir dan menyebutkan nomor pesanan{' '}
              <strong className="text-foreground">{order.invoiceNumber}</strong>{' '}
              untuk membayar tunai di tempat.
            </div>
          </div>
        </>
      )}
    </Card>
  )
}
