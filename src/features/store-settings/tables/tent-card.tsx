import cardBrandIcon from '../assets/card-brand-18.svg'
import { QrImage } from './qr-image'
import { qrLink } from './tables-fixtures'
import type { TableRecord } from './tables-fixtures'

const BRAND = { name: 'BANYU BENING', tagline: 'Resto' }

/** The 10 × 15 cm table tent card, as printed. */
export function TentCard({ table }: { table: TableRecord }) {
  return (
    <div className="flex aspect-[360/560] w-full max-w-[360px] flex-col overflow-hidden rounded-[var(--radius-xl)] bg-card shadow-[0_10px_30px_rgb(34_46_80/0.15)]">
      <div className="flex h-24 shrink-0 items-center justify-center gap-2.5 bg-primary">
        <span className="flex size-9 items-center justify-center rounded-full bg-card">
          <img src={cardBrandIcon} alt="" width={18} height={18} />
        </span>
        <div className="flex flex-col gap-px">
          <p className="text-[15px] leading-[1.1] font-bold tracking-[1.5px] text-primary-foreground">
            {BRAND.name}
          </p>
          <p className="text-[11px] leading-[1.2] text-primary-foreground/70">
            {BRAND.tagline}
          </p>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 px-6 py-5 text-center">
        <p className="text-[10px] font-bold tracking-[1.5px] text-muted-foreground">
          TABLE
        </p>
        <p className="text-[56px] leading-[1.05] font-bold tracking-[-1.5px]">
          {table.name}
        </p>
        <div className="w-[55%] pt-3.5 pb-3">
          <QrImage
            value={qrLink(table)}
            className="aspect-square w-full rounded-[var(--radius-md)]"
          />
        </div>
        <p className="text-[18px] leading-[1.3] font-bold">Scan to order</p>
        <p className="text-[13px] text-muted-foreground">
          Pindai untuk memesan
        </p>
      </div>
      <div className="flex h-11 shrink-0 items-center justify-center bg-secondary-soft px-3 text-[12px] font-medium">
        Pay at the counter with cash or QRIS
      </div>
    </div>
  )
}
