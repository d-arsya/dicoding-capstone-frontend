import { SurfaceCard } from '#/components/ui/card'
import { cn } from '#/lib/utils'
import historyIcon from '../assets/history-20.svg'
import type { TaxHistoryRow } from './tax-fixtures'

const columns = 'md:grid-cols-3'

function HistoryRow({ row }: { row: TaxHistoryRow }) {
  return (
    <div
      role="row"
      className={cn(
        'grid gap-x-4 gap-y-0.5 py-3.5 text-[13px] not-last:border-b not-last:border-border',
        columns,
        row.isNew &&
          'rounded-[var(--radius-md)] border-transparent bg-success-soft px-2.5 text-success-foreground not-last:border-b-0',
      )}
    >
      <div role="cell" className="flex items-center gap-2">
        {row.dateTime}
        {row.isNew ? (
          <span className="rounded-full bg-card px-2 py-0.5 text-[9px] font-bold tracking-[1px] text-success-foreground">
            NEW
          </span>
        ) : null}
      </div>
      <div role="cell" className="font-semibold">
        {row.change}
        {row.changeNote ? (
          <span className="font-normal text-muted-foreground">
            {' '}
            · {row.changeNote}
          </span>
        ) : null}
      </div>
      <div role="cell">
        {row.by}{' '}
        <span className={row.isNew ? undefined : 'text-muted-foreground'}>
          · {row.role}
        </span>
      </div>
    </div>
  )
}

export function TaxHistoryCard({ rows }: { rows: readonly TaxHistoryRow[] }) {
  return (
    <SurfaceCard className="gap-3 px-5 py-6 md:px-7">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <img src={historyIcon} alt="" width={20} height={20} />
        <h2 className="text-[18px] leading-[1.3] font-semibold whitespace-nowrap">
          Change history
        </h2>
        <p className="min-w-0 flex-1 basis-48 text-[12px] text-muted-foreground">
          Each order keeps the rate it was placed with
        </p>
      </div>
      <div role="table" aria-label="Tax rate change history">
        <div
          role="row"
          className={cn(
            'hidden gap-x-4 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid',
            columns,
          )}
        >
          <div role="columnheader">Date & time</div>
          <div role="columnheader">Change</div>
          <div role="columnheader">Changed by</div>
        </div>
        {rows.map((row) => (
          <HistoryRow key={row.id} row={row} />
        ))}
      </div>
    </SurfaceCard>
  )
}
