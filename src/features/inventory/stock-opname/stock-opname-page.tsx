import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import { TODAY, formatDay, stockOf } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { StartCountDialog } from './start-count-dialog'
import { pastCounts, totalsOf } from './opname-model'
import type { OpnameSheet, SheetStatus } from './opname-model'
import { useOpnameStore } from './opname-store'

const columns = 'xl:grid-cols-[1.1fr_1.3fr_1fr_1.4fr_1fr_1fr]'

const statusStyle: Record<SheetStatus, { label: string; className: string }> = {
  counting: {
    label: 'Counting',
    className: 'bg-info-soft text-info-foreground',
  },
  review: {
    label: 'Review differences',
    className: 'bg-warning-soft text-warning-foreground',
  },
  posted: {
    label: 'Posted · waiting for review',
    className: 'bg-warning-soft text-warning-foreground',
  },
  reviewed: {
    label: 'Posted · reviewed',
    className: 'bg-success-soft text-success-foreground',
  },
}

function StatusPill({ status }: { status: SheetStatus }) {
  const style = statusStyle[status]
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap',
        style.className,
      )}
    >
      {style.label}
    </span>
  )
}

interface Row {
  id: string
  date: string
  time: string
  scopeLabel: string
  status: SheetStatus
  netLoss: number | null
  countedBy: string
  open: boolean
}

function rowOf(sheet: OpnameSheet, netOf: (sheet: OpnameSheet) => number): Row {
  const posted = sheet.status === 'posted' || sheet.status === 'reviewed'
  return {
    id: sheet.id,
    date: sheet.date,
    time: sheet.postedTime ?? sheet.snapshotTime,
    scopeLabel: `${sheet.lines.length} · ${sheet.scope === 'full' ? 'full' : 'selected'}`,
    status: sheet.status,
    netLoss: posted ? -netOf(sheet) : null,
    countedBy: sheet.countedBy,
    open: true,
  }
}

export function StockOpnamePage() {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const sheets = useOpnameStore((state) => state.sheets)
  const navigate = useNavigate()
  const [dialogOpen, setDialogOpen] = useState(false)

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const flagged = ingredients.filter((entry) => stockOf(entry, batches) < 0)
  const inProgress = sheets.find(
    (sheet) => sheet.status === 'counting' || sheet.status === 'review',
  )

  const rows: Row[] = [
    ...sheets.map((sheet) =>
      rowOf(sheet, (entry) => totalsOf(entry.lines, byId).net),
    ),
    ...pastCounts.map((count): Row => ({
      id: count.id,
      date: count.date,
      time: count.time,
      scopeLabel: `${count.count} · ${count.scope === 'full' ? 'full' : 'selected'}`,
      status: 'reviewed',
      netLoss: count.netLoss,
      countedBy: count.countedBy,
      open: false,
    })),
  ]

  const openSheet = (id: string) =>
    void navigate({
      to: '/inventory/stock-opname/$opnameId',
      params: { opnameId: id },
    })

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'Stock Opname' }]}
        title="Stock Opname"
        actions={
          <Button
            onClick={() =>
              inProgress ? openSheet(inProgress.id) : setDialogOpen(true)
            }
          >
            {inProgress ? 'Continue Count' : 'Start a Count'}
          </Button>
        }
      />

      {flagged.length > 0 ? (
        <div className="flex items-center gap-3 rounded-[var(--radius-xl)] bg-danger-soft px-[18px] py-3.5">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-destructive"
          />
          <p className="text-[13px] font-semibold text-danger-foreground">
            {flagged.length}{' '}
            {flagged.length === 1 ? 'ingredient' : 'ingredients'} flagged for a
            count: {flagged.map((entry) => entry.name).join(', ')}
            {flagged.length === 1 ? ' (below zero since 13:52)' : ''}
          </p>
        </div>
      ) : null}

      <SurfaceCard className="gap-0 px-4 py-5 md:px-6 lg:flex-1">
        <div
          role="row"
          className={cn(
            'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
            columns,
          )}
        >
          <div role="columnheader">Document</div>
          <div role="columnheader">Date</div>
          <div role="columnheader">Ingredients</div>
          <div role="columnheader">Status</div>
          <div role="columnheader" className="text-right">
            Net loss
          </div>
          <div role="columnheader" className="pl-8">
            Counted by
          </div>
        </div>
        <div
          role="table"
          aria-label="Stock opname documents"
          className="flex flex-col"
        >
          {rows.map((row) => {
            const when = `${formatDay(row.date)}${row.date === TODAY ? '' : ' 2026'} · ${row.time}`
            const net =
              row.netLoss === null
                ? '—'
                : `${row.netLoss < 0 ? '+' : ''}${formatRupiah(Math.abs(row.netLoss))}`
            const content = (
              <>
                <div className="flex flex-col gap-1.5 xl:hidden">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-semibold">{row.id}</span>
                    <StatusPill status={row.status} />
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    {when} · {row.scopeLabel} ingredients · {row.countedBy}
                  </p>
                  <p className="text-[13px]">Net loss {net}</p>
                </div>
                <div
                  className={cn(
                    'hidden items-center gap-x-3 text-[13px] xl:grid',
                    columns,
                  )}
                >
                  <span className="font-semibold">{row.id}</span>
                  <span>{when}</span>
                  <span>{row.scopeLabel}</span>
                  <span>
                    <StatusPill status={row.status} />
                  </span>
                  <span className="text-right">{net}</span>
                  <span className="pl-8">{row.countedBy}</span>
                </div>
              </>
            )
            const classes =
              'block w-full border-b border-border py-4 text-left last:border-b-0'
            return row.open ? (
              <button
                key={row.id}
                type="button"
                role="row"
                onClick={() => openSheet(row.id)}
                className={cn(
                  classes,
                  'outline-none hover:bg-muted/40 focus-visible:bg-muted/40',
                )}
              >
                {content}
              </button>
            ) : (
              <div key={row.id} role="row" className={classes}>
                {content}
              </div>
            )
          })}
        </div>
      </SurfaceCard>

      <StartCountDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onStarted={openSheet}
      />
    </div>
  )
}
