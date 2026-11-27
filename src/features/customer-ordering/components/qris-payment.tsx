import { useState } from 'react'
import {
  CheckCircle2,
  Clock3,
  LoaderCircle,
  QrCode,
  Upload,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Card } from '#/components/ui/card'
import type { PublicOrder } from '#/lib/api/public-ordering'
import { rupiah } from '../customer-format'

type QrisPaymentProps = {
  order: PublicOrder
  latestProof: PublicOrder['proofAttempts'][number] | undefined
  uploading: boolean
  error: string | null
  onFile: (file: File) => void
}

export function QrisPayment({
  order,
  latestProof,
  uploading,
  error,
  onFile,
}: QrisPaymentProps) {
  const [fileError, setFileError] = useState<string | null>(null)
  const canUpload =
    order.paymentStatus === 'pending_proof' || order.canResubmitPaymentProof
  return (
    <Card className="p-5 shadow-none">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <QrCode aria-hidden="true" />
        </span>
        <span>
          <h2 className="text-[15px] font-bold">Pembayaran QRIS</h2>
          <p className="text-[11px] text-muted-foreground">
            Bayar tepat {rupiah.format(order.payment.chargedAmount)}
          </p>
        </span>
      </div>

      {order.qris && canUpload ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-[180px_1fr] sm:items-center">
          <img
            src={order.qris.qrisUrl}
            alt="QRIS restoran"
            className="mx-auto aspect-square w-44 rounded-2xl border border-border bg-white p-2"
          />
          <div>
            <ol className="space-y-2 text-[12px] leading-5 text-muted-foreground">
              <li>1. Scan QR dengan aplikasi pembayaran.</li>
              <li>2. Masukkan total sesuai pesanan.</li>
              <li>3. Simpan lalu unggah bukti pembayaran.</li>
            </ol>
            <label className="mt-4 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground">
              {uploading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              {uploading ? 'Mengirim bukti…' : 'Pilih bukti pembayaran'}
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  if (
                    !['image/jpeg', 'image/png', 'image/webp'].includes(
                      file.type,
                    ) ||
                    file.size <= 0 ||
                    file.size > 5 * 1024 * 1024
                  ) {
                    setFileError(
                      'Gunakan berkas JPEG, PNG, atau WebP maksimal 5 MB.',
                    )
                    return
                  }
                  setFileError(null)
                  onFile(file)
                }}
              />
            </label>
          </div>
        </div>
      ) : null}

      {latestProof?.status === 'pending_verification' ? (
        <Alert className="mt-4" variant="warning">
          <Clock3 />
          <AlertTitle>Bukti sedang diperiksa</AlertTitle>
          <AlertDescription>
            Kasir akan memverifikasi bukti sebelum pesanan diproses.
          </AlertDescription>
        </Alert>
      ) : null}
      {latestProof?.status === 'accepted' ? (
        <Alert className="mt-4" variant="success">
          <CheckCircle2 />
          <AlertTitle>Pembayaran diterima</AlertTitle>
          <AlertDescription>
            Pesanan sudah masuk ke proses restoran.
          </AlertDescription>
        </Alert>
      ) : null}
      {latestProof?.status === 'rejected' ? (
        <Alert className="mt-4" variant="danger">
          <QrCode />
          <AlertTitle>Bukti pembayaran ditolak</AlertTitle>
          <AlertDescription>
            {latestProof.rejectionNote ||
              rejectionCopy(latestProof.rejectionCode)}
            {order.canResubmitPaymentProof
              ? ' Silakan unggah bukti yang benar.'
              : ''}
          </AlertDescription>
        </Alert>
      ) : null}
      {error || fileError ? (
        <Alert className="mt-4" variant="danger">
          <Upload />
          <AlertTitle>Bukti belum terkirim</AlertTitle>
          <AlertDescription>{error ?? fileError}</AlertDescription>
        </Alert>
      ) : null}
    </Card>
  )
}

function rejectionCopy(code: string | null) {
  const labels: Record<string, string> = {
    unreadable: 'Bukti tidak dapat dibaca.',
    amount_mismatch: 'Nominal pada bukti tidak sesuai.',
    wrong_recipient: 'Tujuan pembayaran tidak sesuai.',
    duplicate: 'Bukti ini sudah pernah digunakan.',
    other: 'Bukti belum dapat diterima.',
  }
  return code
    ? (labels[code] ?? 'Bukti belum dapat diterima.')
    : 'Bukti belum dapat diterima.'
}
