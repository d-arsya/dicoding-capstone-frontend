import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button, buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import plusIcon from '../assets/plus-20-light.svg'
import searchIcon from '../assets/search-18.svg'
import { StatTile } from '../components/stat-tile'
import { ExpChip, StatusChip } from '../components/status-chips'
import {
  EXP_WARNING_DAYS,
  daysUntil,
  formatDate,
  formatQty,
  statusOf,
  stockOf,
} from '../inventory-model'
import type { Batch, Ingredient, StockStatus } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { deductedToday } from './warehouse-fixtures'

const columns = 'xl:grid-cols-[1.5fr_0.9fr_0.9fr_0.9fr_0.7fr_1.5fr_1.1fr]'

interface Row {
  entry: Ingredient
  stock: number
  status: StockStatus
  batchCount: number
  nextExp: string | null
}

function buildRow(entry: Ingredient, batches: readonly Batch[]): Row {
  const stock = stockOf(entry, batches)
  const live = batches.filter(
    (batch) =>
      batch.ingredientId === entry.id &&
      !batch.discarded &&
      batch.remaining > 0,
  )
  const upcoming = live
    .filter((batch) => daysUntil(batch.expDate) >= 0)
    .map((batch) => batch.expDate)
    .sort()
  return {
    entry,
    stock,
    status: statusOf(stock, entry.safeLevel),
    batchCount: live.length,
    nextExp: upcoming[0] ?? null,
  }
}

function urgency(row: Row): number {
  if (row.status === 'below-zero') return -Infinity
  return row.stock / row.entry.safeLevel
}

function StockText({ row }: { row: Row }) {
  const negative = row.status === 'below-zero'
  return (
    <span
      className={cn(
        'font-semibold',
        negative && 'font-bold text-danger-foreground',
      )}
    >
      {formatQty(row.stock, row.entry.unit)}
    </span>
  )
}

function WarehouseRow({ row, onOpen }: { row: Row; onOpen: () => void }) {
  const { entry } = row
  const negative = row.status === 'below-zero'
  return (
    <button
      type="button"
      role="row"
      onClick={onOpen}
      className={cn(
        'block w-full border-b border-border py-3.5 text-left outline-none last:border-b-0 hover:bg-muted/40 focus-visible:bg-muted/40',
        negative && 'bg-danger-soft hover:bg-danger-soft',
      )}
    >
      {/* Below xl: stacked */}
      <div className="flex flex-col gap-1.5 px-1 xl:hidden">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold">{entry.name}</span>
          {negative ? (
            <span className="flex h-[22px] items-center rounded-full bg-card px-2.5 text-[11px] font-semibold text-danger-foreground">
              Below zero
            </span>
          ) : (
            <StatusChip status={row.status} size="sm" />
          )}
        </div>
        <p className="text-[12px] text-muted-foreground">
          <StockText row={row} /> in stock · safe level{' '}
          {formatQty(entry.safeLevel, entry.unit)} · {row.batchCount}{' '}
          {row.batchCount === 1 ? 'batch' : 'batches'}
        </p>
        <p className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
          {row.nextExp ? (
            <>
              Next EXP {formatDate(row.nextExp)}
              <ExpChip expDate={row.nextExp} />
            </>
          ) : (
            'No batch in stock'
          )}
          <span className="ml-auto">
            {formatRupiah(entry.costPerUnit)}/{entry.unit}
          </span>
        </p>
      </div>
      {/* xl: columns */}
      <div
        className={cn(
          'hidden items-center gap-x-3 px-1 text-[13px] xl:grid',
          columns,
        )}
      >
        <span className="font-semibold">{entry.name}</span>
        <span className="text-right">
          <StockText row={row} />
        </span>
        <span className="text-right">
          {formatQty(entry.safeLevel, entry.unit)}
        </span>
        <span>
          {negative ? (
            <span className="inline-flex h-[26px] items-center rounded-full bg-card px-2.5 text-[12px] font-semibold text-danger-foreground">
              Below zero
            </span>
          ) : (
            <StatusChip status={row.status} />
          )}
        </span>
        <span>{row.batchCount}</span>
        <span className="flex items-center gap-2">
          {row.nextExp ? (
            <>
              {formatDate(row.nextExp)}
              <ExpChip expDate={row.nextExp} />
            </>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </span>
        <span className="text-right">
          {formatRupiah(entry.costPerUnit)}/{entry.unit}
        </span>
      </div>
    </button>
  )
}

export function WarehousePage() {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const rows = useMemo(
    () =>
      ingredients
        .map((entry) => buildRow(entry, batches))
        .sort((a, b) => urgency(a) - urgency(b)),
    [ingredients, batches],
  )
  const visible = rows.filter((row) =>
    row.entry.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  const lowOrCritical = rows.filter(
    (row) => row.status === 'low' || row.status === 'critical',
  ).length
  const belowZero = rows.filter((row) => row.status === 'below-zero').length
  const expiringBatches = batches.filter(
    (batch) =>
      !batch.discarded &&
      batch.remaining > 0 &&
      daysUntil(batch.expDate) >= 0 &&
      daysUntil(batch.expDate) <= EXP_WARNING_DAYS,
  ).length

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'Warehouse' }]}
        title="Warehouse"
        actions={
          <>
            <Link
              to="/inventory/stock-opname"
              className={buttonVariants({ variant: 'outline' })}
            >
              Stock Opname
            </Link>
            <Link
              to="/inventory/purchases/new"
              className={cn(buttonVariants(), 'gap-2 pl-5')}
            >
              <img src={plusIcon} alt="" width={20} height={20} />
              New Purchase
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Ingredients" value={rows.length} />
        <StatTile label="Low or critical" value={lowOrCritical} />
        <StatTile
          label={`Expiring in ${EXP_WARNING_DAYS} days`}
          value={expiringBatches}
          unit={expiringBatches === 1 ? 'batch' : 'batches'}
        />
        <StatTile
          label="Below zero"
          value={belowZero}
          aside={
            belowZero > 0 ? (
              <span className="flex h-7 items-center rounded-full bg-danger-soft px-3 text-[12px] font-semibold whitespace-nowrap text-danger-foreground">
                Needs opname
              </span>
            ) : null
          }
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_408px]">
        <SurfaceCard className="gap-3.5 px-4 py-5 md:px-6">
          <div className="relative w-full md:w-[280px]">
            <img
              src={searchIcon}
              alt=""
              width={18}
              height={18}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
            />
            <input
              type="search"
              aria-label="Search ingredients"
              placeholder="Search ingredient"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-12 w-full rounded-full border border-border bg-card pr-[17px] pl-[45px] text-[13px] outline-none placeholder:text-[var(--text-disabled)] focus:border-primary"
            />
          </div>

          <div
            role="table"
            aria-label="Warehouse stock"
            className="flex flex-col"
          >
            <div
              role="row"
              className={cn(
                'hidden gap-x-3 border-b border-border px-1 pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
                columns,
              )}
            >
              <div role="columnheader">Ingredient</div>
              <div role="columnheader" className="text-right">
                In stock
              </div>
              <div role="columnheader" className="text-right">
                Safe level
              </div>
              <div role="columnheader">Status</div>
              <div role="columnheader">Batches</div>
              <div role="columnheader">Next to expire</div>
              <div role="columnheader" className="text-right">
                Cost per unit
              </div>
            </div>
            {visible.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted-foreground">
                No ingredient matches “{query}”.
              </p>
            ) : (
              visible.map((row) => (
                <WarehouseRow
                  key={row.entry.id}
                  row={row}
                  onOpen={() =>
                    void navigate({
                      to: '/inventory/warehouse/$ingredientId',
                      params: { ingredientId: row.entry.id },
                    })
                  }
                />
              ))
            )}
          </div>

          <p className="mt-auto text-[12px] text-muted-foreground">
            Showing {visible.length} of {rows.length} · sorted by urgency ·
            stock updates automatically when an order is paid
          </p>
        </SurfaceCard>

        <SurfaceCard className="gap-3.5 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Deducted today
            </h2>
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-success-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-success"
              />
              Live
            </span>
          </div>
          <div className="flex flex-col">
            {deductedToday.map((entry) => (
              <div
                key={entry.order}
                className="flex flex-col gap-0.5 border-b border-border py-3 last:border-b-0"
              >
                <p className="text-[12px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {entry.order}
                  </span>{' '}
                  · {entry.place} {entry.time}
                </p>
                <p className="text-[13px] font-semibold">{entry.item}</p>
                <p className="text-[12px] leading-[1.45] text-muted-foreground">
                  {entry.summary}
                </p>
                {entry.shortNote ? (
                  <p className="text-[12px] font-semibold text-danger-foreground">
                    {entry.shortNote}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          <Button variant="outline" className="mt-auto h-11 w-full text-[13px]">
            See Full Usage Log
          </Button>
        </SurfaceCard>
      </div>
    </div>
  )
}
