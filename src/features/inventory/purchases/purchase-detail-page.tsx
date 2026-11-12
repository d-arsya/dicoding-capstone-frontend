import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import plusIcon from '../assets/plus-20-light.svg'
import warningIcon from '../assets/warning-18.svg'
import { ExpChip, StatusChip } from '../components/status-chips'
import { WEEK_START } from '../inventory-fixtures'
import {
  EXP_WARNING_DAYS,
  daysUntil,
  formatDate,
  formatNumber,
  formatQty,
  formatQtySmart,
  statusLabels,
  statusOf,
  stockOf,
} from '../inventory-model'
import type { Batch, Ingredient } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'

const gridColumns = 'grid-cols-[1.1fr_1.3fr_0.9fr_1fr_1.1fr_1.6fr]'

function criticalCount(
  ingredients: readonly Ingredient[],
  batches: readonly Batch[],
) {
  return ingredients.filter(
    (entry) =>
      statusOf(stockOf(entry, batches), entry.safeLevel) === 'critical',
  ).length
}

export function PurchaseDetailPage({
  purchaseId,
  saved,
}: {
  purchaseId: string
  saved?: boolean
}) {
  const purchases = useInventoryStore((state) => state.purchases)
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const [toastOpen, setToastOpen] = useState(saved === true)

  const purchase = purchases.find((entry) => entry.id === purchaseId)
  if (!purchase) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
        <PageHeader
          crumbs={[
            { label: 'Inventory' },
            { label: 'Purchases', to: '/inventory/purchases' },
          ]}
          title="Purchase not found"
        />
        <p className="text-[13px] text-muted-foreground">
          This purchase doesn’t exist.{' '}
          <Link to="/inventory/purchases" className="font-semibold underline">
            Back to purchases
          </Link>
        </p>
      </div>
    )
  }

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const withoutThis = batches.filter(
    (batch) => batch.purchaseId !== purchase.id,
  )
  const lineIds = new Set(purchase.lines.map((line) => line.ingredientId))

  const statusRows = purchase.lines
    .map((line) => byId.get(line.ingredientId))
    .filter((entry): entry is Ingredient => entry !== undefined)
    .filter((entry, index, all) => all.indexOf(entry) === index)
    .map((entry) => ({
      entry,
      now: stockOf(entry, batches),
      before: statusOf(stockOf(entry, withoutThis), entry.safeLevel),
    }))
  const leftCritical = ingredients
    .filter((entry) => !lineIds.has(entry.id))
    .map((entry) => ({ entry, now: stockOf(entry, batches) }))
    .filter((item) => statusOf(item.now, item.entry.safeLevel) === 'critical')

  const weekSpent = purchases
    .filter((entry) => entry.date >= WEEK_START)
    .reduce((sum, entry) => sum + entry.total, 0)
  const expSoon = purchase.lines
    .filter((line) => daysUntil(line.expDate) <= EXP_WARNING_DAYS)
    .map((line) => byId.get(line.ingredientId)?.name)
    .filter((name): name is string => Boolean(name))
  const nowCritical = criticalCount(ingredients, batches)
  const wasCritical = criticalCount(ingredients, withoutThis)

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Purchases', to: '/inventory/purchases' },
          { label: purchase.id },
        ]}
        title={purchase.id}
        titleAdornment={
          <Badge variant="success" className="h-[26px] text-[12px]">
            Saved
          </Badge>
        }
        subtitle={`${purchase.supplier} · ${formatDate(purchase.date)} · Receipt ${purchase.receipt} · added by ${purchase.addedBy}`}
        actions={
          <>
            <Link
              to="/inventory/warehouse"
              className={buttonVariants({ variant: 'outline' })}
            >
              Open Warehouse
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

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-stretch">
        <SurfaceCard className="gap-3 px-5 py-6 md:px-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Stock batches added
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Used in order of EXP date (FEFO)
            </p>
          </div>

          <div
            role="table"
            aria-label="Stock batches added"
            className="flex flex-col"
          >
            <div
              role="row"
              className={cn(
                'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid',
                gridColumns,
              )}
            >
              <div role="columnheader">Batch</div>
              <div role="columnheader">Ingredient</div>
              <div role="columnheader" className="text-right">
                Qty
              </div>
              <div role="columnheader" className="text-right">
                Cost per unit
              </div>
              <div role="columnheader" className="text-right">
                Line total
              </div>
              <div role="columnheader" className="pl-7">
                EXP date
              </div>
            </div>
            {purchase.lines.map((line) => {
              const entry = byId.get(line.ingredientId)
              const unit = entry?.unit ?? 'kg'
              const costPerUnit = Math.round(line.total / line.quantity)
              return (
                <div
                  key={line.batchId}
                  role="row"
                  className="border-b border-border py-4 last:border-b-0"
                >
                  <div
                    className={cn(
                      'hidden items-center gap-x-3 text-[13px] md:grid',
                      gridColumns,
                    )}
                  >
                    <span className="text-muted-foreground">
                      {line.batchId}
                    </span>
                    <span className="font-semibold">{entry?.name}</span>
                    <span className="text-right">
                      {formatQty(line.quantity, unit)}
                    </span>
                    <span className="text-right">
                      {formatRupiah(costPerUnit)}
                    </span>
                    <span className="text-right font-semibold">
                      {formatRupiah(line.total)}
                    </span>
                    <span className="flex items-center gap-2 pl-7">
                      {formatDate(line.expDate)}
                      <ExpChip expDate={line.expDate} />
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 md:hidden">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="font-semibold">{entry?.name}</span>
                      <span className="font-semibold">
                        {formatRupiah(line.total)}
                      </span>
                    </div>
                    <p className="text-[12px] text-muted-foreground">
                      {line.batchId} · {formatQty(line.quantity, unit)} ·{' '}
                      {formatRupiah(costPerUnit)} / {unit}
                    </p>
                    <p className="flex items-center gap-2 text-[12px]">
                      EXP {formatDate(line.expDate)}
                      <ExpChip expDate={line.expDate} />
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3 border-t border-dashed border-[var(--border-strong)] pt-[15px]">
            <p className="text-[13px] text-muted-foreground">
              {purchase.lines.length} batches
            </p>
            <p className="flex items-baseline gap-3">
              <span className="text-[13px] font-semibold">Total</span>
              <span className="text-[28px] leading-[1.1] font-bold">
                {formatRupiah(purchase.total)}
              </span>
            </p>
          </div>

          {expSoon.length > 0 ? (
            <div className="flex items-start gap-2.5 rounded-[var(--radius-xl)] bg-secondary-soft px-4 py-3.5">
              <img
                src={warningIcon}
                alt=""
                width={18}
                height={18}
                className="mt-px shrink-0"
              />
              <p className="text-[13px] leading-[1.45]">
                {expSoon.join(' and ')} expire within 7 days, so they now appear
                on the EXP warning list. Older batches of the same ingredient
                are used before these.
              </p>
            </div>
          ) : null}
        </SurfaceCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-2.5 p-6">
            <h2 className="pb-1 text-[18px] leading-[1.3] font-semibold">
              Stock status now
            </h2>
            <div className="flex flex-col">
              {statusRows.map(({ entry, now, before }) => {
                const current = statusOf(now, entry.safeLevel)
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2.5 border-b border-border py-2 last:border-b-0"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="text-[13px] font-semibold">{entry.name}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {formatQty(now, entry.unit)}
                      </p>
                    </div>
                    {before !== current ? (
                      <span className="text-[11px] whitespace-nowrap text-muted-foreground line-through">
                        {statusLabels[before]}
                      </span>
                    ) : null}
                    <StatusChip status={current} size="sm" />
                  </div>
                )
              })}
              {leftCritical.map(({ entry, now }) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-2.5 border-b border-border py-2 last:border-b-0"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-[13px] font-semibold">{entry.name}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {formatQtySmart(now, entry.unit)} · not in this purchase
                    </p>
                  </div>
                  <StatusChip status="critical" size="sm" />
                </div>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard className="gap-3.5 p-6 lg:flex-1">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                Owner dashboard
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Updated live, no refresh needed
              </p>
            </div>
            <div className="flex flex-col gap-0.5 rounded-[var(--radius-xl)] bg-background px-4 py-3.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Purchases this week
              </p>
              <p className="flex items-baseline gap-2">
                <span className="text-[22px] font-bold whitespace-nowrap">
                  {formatRupiah(weekSpent)}
                </span>
                <span className="text-[12px] font-semibold text-success-foreground">
                  +{formatRupiah(purchase.total)}
                </span>
              </p>
            </div>
            <div className="flex flex-col gap-0.5 rounded-[var(--radius-xl)] bg-background px-4 py-3.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Critical ingredients
              </p>
              <p className="flex items-baseline gap-2">
                <span className="text-[22px] font-bold">
                  {formatNumber(nowCritical)}
                </span>
                {wasCritical !== nowCritical ? (
                  <span className="text-[12px] text-muted-foreground">
                    was {wasCritical}
                  </span>
                ) : null}
              </p>
            </div>
          </SurfaceCard>
        </div>
      </div>

      <FloatingToast
        open={toastOpen}
        title="Purchase saved"
        description={`${purchase.lines.length} stock batches added to the Warehouse.`}
        onDismiss={() => setToastOpen(false)}
      />
    </div>
  )
}
