import { useMemo, useState } from 'react'
import { Menu } from '@base-ui/react/menu'
import { Link, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button, buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import chevronDownIcon from '../assets/chevron-down-16.svg'
import plusIcon from '../assets/plus-20-light.svg'
import searchIcon from '../assets/search-18.svg'
import { StatTile } from '../components/stat-tile'
import { StatusChip } from '../components/status-chips'
import { WEEK_START } from '../inventory-fixtures'
import {
  formatDay,
  formatQtySmart,
  statusOf,
  stockOf,
} from '../inventory-model'
import type { Purchase } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'

type Period = 'week' | 'all'

const periodLabels: Record<Period, string> = {
  week: 'This week',
  all: 'All time',
}

const columns = 'md:grid-cols-[1.1fr_1fr_1.3fr_1fr_1fr_1fr]'

function dateLabel(purchase: Purchase) {
  return `${formatDay(purchase.date)} · ${purchase.time}`
}

function PurchaseRow({
  purchase,
  onOpen,
}: {
  purchase: Purchase
  onOpen: (() => void) | null
}) {
  const content = (
    <>
      {/* Phone / small tablet: stacked */}
      <div className="flex flex-col gap-1 md:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[13px] font-semibold">{purchase.id}</span>
          <span className="text-[13px] font-semibold">
            {formatRupiah(purchase.total)}
          </span>
        </div>
        <p className="text-[13px]">
          {purchase.supplier} · {purchase.itemsLabel}
        </p>
        <p className="text-[12px] text-muted-foreground">
          {dateLabel(purchase)} · {purchase.addedBy}
        </p>
      </div>
      {/* Tablet / desktop: columns */}
      <div
        className={cn(
          'hidden items-center gap-x-4 text-[13px] md:grid',
          columns,
        )}
      >
        <span>{dateLabel(purchase)}</span>
        <span className="font-semibold">{purchase.id}</span>
        <span>{purchase.supplier}</span>
        <span>{purchase.itemsLabel}</span>
        <span className="text-right font-semibold">
          {formatRupiah(purchase.total)}
        </span>
        <span className="pl-6">{purchase.addedBy}</span>
      </div>
    </>
  )

  const classes =
    'block w-full border-b border-border py-3.5 text-left last:border-b-0'
  return onOpen ? (
    <button
      type="button"
      role="row"
      onClick={onOpen}
      className={cn(
        classes,
        'outline-none hover:bg-muted/40 focus-visible:bg-muted/40',
      )}
    >
      {content}
    </button>
  ) : (
    <div role="row" className={classes}>
      {content}
    </div>
  )
}

export function PurchasesPage() {
  const purchases = useInventoryStore((state) => state.purchases)
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [period, setPeriod] = useState<Period>('week')

  const thisWeek = purchases.filter((purchase) => purchase.date >= WEEK_START)
  const spent = thisWeek.reduce((sum, purchase) => sum + purchase.total, 0)

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return purchases.filter(
      (purchase) =>
        (period === 'all' || purchase.date >= WEEK_START) &&
        (needle === '' ||
          purchase.supplier.toLowerCase().includes(needle) ||
          purchase.id.toLowerCase().includes(needle) ||
          purchase.receipt.toLowerCase().includes(needle)),
    )
  }, [purchases, query, period])
  const rowsTotal = rows.reduce((sum, purchase) => sum + purchase.total, 0)

  const stocked = ingredients.map((entry) => {
    const stock = stockOf(entry, batches)
    return { entry, stock, status: statusOf(stock, entry.safeLevel) }
  })
  const critical = stocked.filter((item) => item.status === 'critical').length
  const runningLow = stocked
    .filter((item) => item.status === 'critical' || item.status === 'low')
    .sort((a, b) => a.stock / a.entry.safeLevel - b.stock / b.entry.safeLevel)
    .slice(0, 4)

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'Purchases' }]}
        title="Purchases"
        actions={
          <Button
            onClick={() => void navigate({ to: '/inventory/purchases/new' })}
            className="gap-2 pl-5"
          >
            <img src={plusIcon} alt="" width={20} height={20} />
            New Purchase
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          label="Spent this week · 3–9 Nov"
          value={formatRupiah(spent)}
        />
        <StatTile label="Purchases this week" value={thisWeek.length} />
        <StatTile
          label="Critical ingredients"
          value={critical}
          aside={
            critical > 0 ? (
              <span className="flex h-7 items-center gap-1.5 rounded-full bg-danger-soft px-3 text-[12px] font-semibold whitespace-nowrap text-danger-foreground">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-destructive"
                />
                Restock needed
              </span>
            ) : null
          }
        />
      </div>

      <div className="grid items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_428px] lg:items-stretch">
        <SurfaceCard className="gap-3.5 px-4 py-5 md:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full md:w-[300px]">
              <img
                src={searchIcon}
                alt=""
                width={18}
                height={18}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
              />
              <input
                type="search"
                aria-label="Search supplier or receipt number"
                placeholder="Search supplier or receipt no."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-11 w-full rounded-full border border-border bg-card pr-[17px] pl-[45px] text-[13px] outline-none placeholder:text-[var(--text-disabled)] focus:border-primary"
              />
            </div>
            <Menu.Root>
              <Menu.Trigger className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-card pr-[15px] pl-[17px] text-[13px] font-medium whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25">
                {periodLabels[period]}
                <img src={chevronDownIcon} alt="" width={16} height={16} />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner align="start" sideOffset={6} className="z-50">
                  <Menu.Popup className="min-w-40 rounded-[var(--radius-lg)] bg-card p-1.5 shadow-[0_10px_15px_rgb(34_46_80/0.15)] outline-none">
                    {(Object.keys(periodLabels) as Period[]).map((key) => (
                      <Menu.Item
                        key={key}
                        onClick={() => setPeriod(key)}
                        className={cn(
                          'flex h-10 cursor-pointer items-center rounded-[var(--radius-md)] px-3 text-[13px] outline-none data-[highlighted]:bg-muted',
                          key === period ? 'font-semibold' : 'font-medium',
                        )}
                      >
                        {periodLabels[key]}
                      </Menu.Item>
                    ))}
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          </div>

          <div role="table" aria-label="Purchases" className="flex flex-col">
            <div
              role="row"
              className={cn(
                'hidden gap-x-4 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid',
                columns,
              )}
            >
              <div role="columnheader">Date</div>
              <div role="columnheader">Receipt</div>
              <div role="columnheader">Supplier</div>
              <div role="columnheader">Items</div>
              <div role="columnheader" className="text-right">
                Total
              </div>
              <div role="columnheader" className="pl-6">
                Added by
              </div>
            </div>
            {rows.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted-foreground">
                No purchases match.
              </p>
            ) : (
              rows.map((purchase) => (
                <PurchaseRow
                  key={purchase.id}
                  purchase={purchase}
                  onOpen={
                    purchase.lines.length > 0
                      ? () =>
                          void navigate({
                            to: '/inventory/purchases/$purchaseId',
                            params: { purchaseId: purchase.id },
                          })
                      : null
                  }
                />
              ))
            )}
          </div>

          <div className="mt-auto flex flex-wrap items-baseline justify-between gap-2 text-[12px]">
            <p className="text-muted-foreground">
              {rows.length} purchases{period === 'week' ? ' this week' : ''}
            </p>
            <p className="font-semibold">Total {formatRupiah(rowsTotal)}</p>
          </div>
        </SurfaceCard>

        <SurfaceCard className="gap-3.5 p-6">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Running low
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Below the safe level for the next 2 days
            </p>
          </div>
          <div className="flex flex-col">
            {runningLow.length === 0 ? (
              <p className="py-3 text-[13px] text-muted-foreground">
                Nothing is running low right now.
              </p>
            ) : (
              runningLow.map(({ entry, stock, status }) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 border-b border-border py-3 last:border-b-0"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-[13px] font-semibold">{entry.name}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {formatQtySmart(stock, entry.unit)} left · needs{' '}
                      {formatQtySmart(entry.safeLevel, entry.unit)}
                    </p>
                  </div>
                  <StatusChip status={status} />
                </div>
              ))
            )}
          </div>
          <Link
            to="/inventory/restock"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-11 w-full text-[13px]',
            )}
          >
            See Restock Suggestions
          </Link>
        </SurfaceCard>
      </div>
    </div>
  )
}
