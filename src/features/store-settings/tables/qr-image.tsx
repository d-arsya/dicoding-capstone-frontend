import { QRCodeSVG } from 'qrcode.react'
import { cn } from '#/lib/utils'

interface QrImageProps {
  value: string
  className?: string
}

/** The QR slot used on table cards and on the printable tent card. */
export function QrImage({ value, className }: QrImageProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-sm)] border border-border bg-card p-px',
        className,
      )}
    >
      <QRCodeSVG
        value={value}
        size={256}
        marginSize={1}
        title="QR code"
        className="size-full"
      />
    </div>
  )
}
