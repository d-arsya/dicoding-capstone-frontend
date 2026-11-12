import { SurfaceCard } from '#/components/ui/card'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import chartIcon from '../assets/chart-20.svg'
import qrIcon from '../assets/qr-20.svg'
import receiptIcon from '../assets/receipt-20.svg'
import { formatRate, previewTax } from './tax-rate'
import { rateUsages, sampleOrder } from './tax-fixtures'
import type { TaxType } from './tax-fixtures'

const usageIcons = { qr: qrIcon, receipt: receiptIcon, chart: chartIcon }

interface ReceiptPreviewCardProps {
  type: TaxType
  /** `null` while the draft rate is invalid. */
  rate: number | null
}

export function ReceiptPreviewCard({ type, rate }: ReceiptPreviewCardProps) {
  const subtotal = sampleOrder.lines.reduce((sum, line) => sum + line.amount, 0)
  const tax = rate === null ? null : previewTax(subtotal, rate)

  return (
    <SurfaceCard className="gap-4 p-6">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2.5">
          <img src={receiptIcon} alt="" width={20} height={20} />
          <h2 className="text-[18px] leading-[1.3] font-semibold">
            Receipt preview
          </h2>
        </div>
        <p className="text-[12px] text-muted-foreground">
          {rate === null
            ? 'Fix the rate to update the preview.'
            : 'Sample order. Updates as you change the rate.'}
        </p>
      </div>

      <div className="flex flex-col gap-2.5 rounded-[var(--radius-xl)] border border-border p-[21px] text-[13px] whitespace-nowrap">
        <p className="text-[12px] text-muted-foreground">
          {sampleOrder.reference}
        </p>
        {sampleOrder.lines.map((line) => (
          <div key={line.id} className="flex justify-between gap-3">
            <p>
              {line.name}{' '}
              <span className="text-muted-foreground">×{line.quantity}</span>
            </p>
            <p>{formatRupiah(line.amount)}</p>
          </div>
        ))}
        <div className="border-t border-dashed border-[var(--border-strong)]" />
        <div className="flex justify-between">
          <p className="text-muted-foreground">Subtotal</p>
          <p>{formatRupiah(subtotal)}</p>
        </div>
        <div
          className={cn(
            'flex justify-between rounded-[var(--radius-md)] px-2.5 py-1.5 font-semibold',
            tax === null
              ? 'bg-danger-soft text-danger-foreground'
              : 'bg-[var(--primary-soft)]',
          )}
        >
          <p>
            {type} {rate === null ? '—' : `${formatRate(rate)}%`}
          </p>
          <p>{tax === null ? '—' : formatRupiah(tax)}</p>
        </div>
        <div className="border-t border-dashed border-[var(--border-strong)]" />
        <div className="flex items-baseline justify-between">
          <p className="font-semibold">Grand total</p>
          <p className="text-[28px] leading-[1.1] font-bold">
            {tax === null ? '—' : formatRupiah(subtotal + tax)}
          </p>
        </div>
      </div>
    </SurfaceCard>
  )
}

export function RateUsageCard() {
  return (
    <SurfaceCard className="gap-3.5 p-6">
      <h2 className="text-[18px] leading-[1.3] font-semibold">
        Where this rate is used
      </h2>
      {rateUsages.map((usage) => (
        <div key={usage.id} className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--primary-soft)]">
            <img src={usageIcons[usage.icon]} alt="" width={20} height={20} />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-[13px] font-semibold">{usage.title}</p>
            <p className="text-[12px] text-muted-foreground">
              {usage.description}
            </p>
          </div>
        </div>
      ))}
    </SurfaceCard>
  )
}
