import type { ReactNode } from 'react'
import { SurfaceCard } from '#/components/ui/card'

interface StatTileProps {
  label: string
  value: ReactNode
  /** Muted text after the value, e.g. "of 25". */
  unit?: string
  /** A pill or badge shown at the right edge. */
  aside?: ReactNode
  /** A small coloured dot before the label (EXP summary cards). */
  dotClassName?: string
}

/** Compact KPI card used at the top of the inventory pages. */
export function StatTile({
  label,
  value,
  unit,
  aside,
  dotClassName,
}: StatTileProps) {
  return (
    <SurfaceCard className="flex-row items-center gap-3 rounded-[var(--radius-xl)] px-5 py-4">
      {dotClassName ? (
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 self-start rounded-full ${dotClassName}`}
          style={{ marginTop: 5 }}
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="flex items-baseline gap-1.5 text-[22px] font-bold">
          {value}
          {unit ? (
            <span className="text-[13px] font-normal text-muted-foreground">
              {unit}
            </span>
          ) : null}
        </p>
      </div>
      {aside}
    </SurfaceCard>
  )
}
