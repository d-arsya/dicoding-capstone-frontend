import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button, buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { PillTabs } from '#/components/ui/tabs'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import checkIcon from '../assets/check-white-18.svg'
import chevronIcon from '../assets/chevron-down-14.svg'
import cloudOffIcon from '../assets/cloud-off-30.svg'
import infoIcon from '../assets/info-gray-18.svg'
import refreshIcon from '../assets/refresh-18-light.svg'
import { StatusChip } from '../components/status-chips'
import { formatQty, statusOf, stockOf } from '../inventory-model'
import type { Ingredient } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { buildPlan, formatPlanQty, roundForDisplay } from './restock-model'
import type { PlanRow } from './restock-model'
import {
  defaultSafety,
  forecast,
  forecastRange,
  howItIsWorkedOut,
  lastGoodForecast,
  packs,
  safetyOptions,
} from './restock-fixtures'
import type { Horizon } from './restock-fixtures'
import { useRestockStore } from './restock-store'

const columns = 'xl:grid-cols-[32px_1.5fr_1fr_1fr_1fr_1fr_0.9fr]'

function CheckBox({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border-[1.5px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:opacity-40',
        checked
          ? 'border-primary bg-primary'
          : 'border-[var(--border-strong)] bg-card',
      )}
    >
      {checked ? <img src={checkIcon} alt="" width={16} height={16} /> : null}
    </button>
  )
}

function ForecastChart({ horizon }: { horizon: Horizon }) {
  const days = forecast[horizon]
  const peak = Math.max(...days.map((day) => day.portions))
  const busy = new Set(
    [...days]
      .sort((a, b) => b.portions - a.portions)
      .slice(0, 2)
      .map((day) => day),
  )
  return (
    <SurfaceCard className="gap-3 px-5 py-5 md:px-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-[18px] leading-[1.3] font-semibold">
          Forecast portions · {forecastRange[horizon]}
        </h2>
        <p className="text-[12px] text-muted-foreground">
          All menu items · updated today 06:00
        </p>
      </div>
      <div
        role="img"
        aria-label={`Forecast portions per day: ${days.map((day) => `${day.day} ${day.portions}`).join(', ')}`}
        className="flex h-[168px] items-end gap-1.5 pt-6 sm:gap-3"
      >
        {days.map((day, index) => (
          <div
            key={`${day.day}-${index}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
          >
            <span className="text-[11px] font-semibold">{day.portions}</span>
            <div
              className={cn(
                'w-full rounded-t-[var(--radius-sm)]',
                busy.has(day) ? 'bg-primary' : 'bg-[var(--primary-soft)]',
              )}
              style={{ height: `${(day.portions / peak) * 100 * 0.78}%` }}
            />
            <span className="text-[11px] text-muted-foreground">{day.day}</span>
          </div>
        ))}
      </div>
    </SurfaceCard>
  )
}

function PlanTableRow({
  row,
  checked,
  onToggle,
}: {
  row: PlanRow
  checked: boolean
  onToggle: (next: boolean) => void
}) {
  const { ingredient, toBuy } = row
  const unit = ingredient.unit
  const nothing = toBuy <= 0
  return (
    <div role="row" className="border-b border-border py-3 last:border-b-0">
      <div className="flex flex-col gap-1.5 xl:hidden">
        <div className="flex items-center gap-3">
          <CheckBox
            checked={checked}
            disabled={nothing}
            label={`Buy ${ingredient.name}`}
            onChange={onToggle}
          />
          <span className="flex-1 text-[13px] font-semibold">
            {ingredient.name}
          </span>
          <StatusChip status={row.status} size="sm" />
        </div>
        <p className="pl-9 text-[12px] text-muted-foreground">
          Need {formatPlanQty(row.need, unit)} · with safety{' '}
          {formatPlanQty(row.withSafety, unit)} · in stock{' '}
          {formatPlanQty(row.stock, unit)}
        </p>
        <p className="pl-9 text-[13px]">
          To buy{' '}
          <span className="font-bold">
            {nothing ? '0' : formatPlanQty(toBuy, unit)}
          </span>
        </p>
      </div>
      <div
        className={cn(
          'hidden items-center gap-x-3 text-[13px] xl:grid',
          columns,
        )}
      >
        <CheckBox
          checked={checked}
          disabled={nothing}
          label={`Buy ${ingredient.name}`}
          onChange={onToggle}
        />
        <span className="font-semibold">{ingredient.name}</span>
        <span className="text-right">{formatPlanQty(row.need, unit)}</span>
        <span className="text-right">
          {formatPlanQty(row.withSafety, unit)}
        </span>
        <span className="text-right">{formatPlanQty(row.stock, unit)}</span>
        <span className="text-right font-bold">
          {nothing ? '0' : formatPlanQty(toBuy, unit)}
        </span>
        <span className="pl-4">
          <StatusChip status={row.status} size="sm" />
        </span>
      </div>
    </div>
  )
}

function Suggestions() {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const setSelection = useRestockStore((state) => state.setSelection)
  const navigate = useNavigate()
  const [horizon, setHorizon] = useState<Horizon>(7)
  const [safety, setSafety] = useState<number>(defaultSafety)
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set())

  const rows = buildPlan(ingredients, batches, horizon, safety)
  const buyable = rows.filter((row) => row.toBuy > 0)
  const chosen = buyable.filter((row) => !excluded.has(row.ingredient.id))
  const estimate = chosen.reduce(
    (sum, row) => sum + row.toBuy * row.ingredient.costPerUnit,
    0,
  )
  const supplierCount = new Set(
    chosen.map((row) => packs[row.ingredient.id]?.supplier),
  ).size

  const toggle = (id: string, on: boolean) =>
    setExcluded((current) => {
      const next = new Set(current)
      if (on) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'Restock suggestions' }]}
        title="Restock suggestions"
        actions={
          <>
            <PillTabs
              aria-label="Forecast period"
              value={String(horizon)}
              onValueChange={(value) => setHorizon(value === '14' ? 14 : 7)}
              items={[
                { label: 'Next 7 days', value: '7' },
                { label: '14 days', value: '14' },
              ]}
            />
            <label className="flex h-12 items-center gap-2 rounded-full border border-border bg-card pr-3 pl-4 text-[13px]">
              <span className="text-muted-foreground">Safety stock</span>
              <span className="relative">
                <select
                  aria-label="Safety stock"
                  value={safety}
                  onChange={(event) => setSafety(Number(event.target.value))}
                  className="h-8 appearance-none bg-transparent pr-6 font-semibold outline-none"
                >
                  {safetyOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}%
                    </option>
                  ))}
                </select>
                <img
                  src={chevronIcon}
                  alt=""
                  width={14}
                  height={14}
                  className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2"
                />
              </span>
            </label>
          </>
        }
      />

      <ForecastChart horizon={horizon} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_380px]">
        <SurfaceCard className="gap-2.5 px-4 py-5 md:px-6">
          <h2 className="text-[18px] leading-[1.3] font-semibold">
            What to buy
          </h2>
          <div
            role="row"
            className={cn(
              'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
              columns,
            )}
          >
            <span />
            <span>Ingredient</span>
            <span className="text-right">Need · {horizon} days</span>
            <span className="text-right">+ Safety {safety}%</span>
            <span className="text-right">In stock</span>
            <span className="text-right">To buy</span>
            <span className="pl-4">Status</span>
          </div>
          <div role="table" aria-label="What to buy" className="flex flex-col">
            {rows.map((row) => (
              <PlanTableRow
                key={row.ingredient.id}
                row={row}
                checked={row.toBuy > 0 && !excluded.has(row.ingredient.id)}
                onToggle={(next) => toggle(row.ingredient.id, next)}
              />
            ))}
          </div>
          <p className="mt-auto text-[12px] text-muted-foreground">
            Expired batches don’t count as stock. Use these numbers as a guide
            and adjust to pack sizes.
          </p>
        </SurfaceCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-3 p-6">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Selected to buy
            </h2>
            <div className="flex justify-between text-[13px]">
              <span className="text-muted-foreground">Ingredients</span>
              <span className="font-semibold">
                {chosen.length} of {rows.length}
              </span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-muted-foreground">Suppliers</span>
              <span className="font-semibold">{supplierCount}</span>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-strong)] pt-[11px]">
              <span className="text-[13px] font-semibold">Estimated cost</span>
              <span className="text-[22px] font-bold">
                {formatRupiah(Math.round(estimate))}
              </span>
            </div>
            <p className="text-[12px] text-muted-foreground">
              Based on each ingredient’s last purchase price
            </p>
            <Button
              className="h-[52px] w-full"
              disabled={chosen.length === 0}
              onClick={() => {
                setSelection(
                  chosen.map((row) => ({
                    ingredientId: row.ingredient.id,
                    suggested: row.toBuy,
                  })),
                )
                void navigate({ to: '/inventory/restock/drafts' })
              }}
            >
              Create Purchases
            </Button>
          </SurfaceCard>

          <SurfaceCard className="gap-2.5 p-6 lg:flex-1">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              How this is worked out
            </h2>
            <ol className="flex flex-col gap-2.5">
              {howItIsWorkedOut.map((step, index) => (
                <li key={step} className="flex items-start gap-3 text-[13px]">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[12px] font-bold text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="pt-0.5 leading-[1.4]">
                    {index === 2 ? `Add ${safety}% safety stock` : step}
                  </span>
                </li>
              ))}
            </ol>
          </SurfaceCard>
        </div>
      </div>
    </div>
  )
}

function belowSafe(
  ingredients: readonly Ingredient[],
  stockFor: (ingredient: Ingredient) => number,
) {
  return ingredients
    .map((ingredient) => {
      const stock = stockFor(ingredient)
      return {
        ingredient,
        stock,
        short: roundForDisplay(ingredient.safeLevel - stock),
        status: statusOf(stock, ingredient.safeLevel),
      }
    })
    .filter((item) => item.status !== 'safe')
    .sort(
      (a, b) =>
        b.short / b.ingredient.safeLevel - a.short / a.ingredient.safeLevel,
    )
}

function Offline({ onRetry }: { onRetry: () => void }) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const rows = belowSafe(ingredients, (entry) => stockOf(entry, batches))

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'Restock suggestions' }]}
        title="Restock suggestions"
        actions={
          <div aria-hidden="true" className="opacity-50">
            <PillTabs
              aria-label="Forecast period"
              value="7"
              onValueChange={() => undefined}
              items={[
                { label: 'Next 7 days', value: '7', disabled: true },
                { label: '14 days', value: '14', disabled: true },
              ]}
            />
          </div>
        }
      />

      <SurfaceCard className="flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:gap-5 md:px-7">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-[var(--radius-xl)] bg-muted">
          <img src={cloudOffIcon} alt="" width={30} height={30} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-[22px] leading-tight font-bold">
            Suggestions aren’t available right now
          </h2>
          <p className="text-[14px] leading-normal text-muted-foreground">
            The forecast is still loading or temporarily offline. Your stock,
            purchases and orders are not affected. Try again in a few minutes,
            or plan from current stock below.
          </p>
        </div>
        <Button onClick={onRetry} className="gap-2 pl-5">
          <img src={refreshIcon} alt="" width={18} height={18} />
          Try Again
        </Button>
      </SurfaceCard>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_360px]">
        <SurfaceCard className="gap-2 px-4 py-5 md:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Below safe level now
            </h2>
            <p className="text-[12px] text-muted-foreground">
              From current stock, without a forecast
            </p>
          </div>
          <div
            role="row"
            className="hidden grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid"
          >
            <span>Ingredient</span>
            <span className="text-right">In stock</span>
            <span className="text-right">Safe level</span>
            <span className="text-right">Short by</span>
            <span className="pl-8">Status</span>
          </div>
          <div
            role="table"
            aria-label="Below safe level"
            className="flex flex-col"
          >
            {rows.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-muted-foreground">
                Everything is at or above its safe level.
              </p>
            ) : (
              rows.map(({ ingredient, stock, short, status }) => (
                <div
                  key={ingredient.id}
                  role="row"
                  className="border-b border-border py-3.5 last:border-b-0"
                >
                  <div className="hidden grid-cols-[1.4fr_1fr_1fr_1fr_1fr] items-center gap-x-3 text-[13px] md:grid">
                    <span className="font-semibold">{ingredient.name}</span>
                    <span
                      className={cn(
                        'text-right',
                        status === 'below-zero' && 'text-danger-foreground',
                      )}
                    >
                      {formatQty(stock, ingredient.unit)}
                    </span>
                    <span className="text-right">
                      {formatQty(ingredient.safeLevel, ingredient.unit)}
                    </span>
                    <span className="text-right font-bold">
                      {formatQty(short, ingredient.unit)}
                    </span>
                    <span className="pl-8">
                      <StatusChip status={status} />
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 md:hidden">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[13px] font-semibold">
                        {ingredient.name}
                      </span>
                      <span className="text-[12px] text-muted-foreground">
                        {formatQty(stock, ingredient.unit)} of{' '}
                        {formatQty(ingredient.safeLevel, ingredient.unit)} ·
                        short by {formatQty(short, ingredient.unit)}
                      </span>
                    </div>
                    <StatusChip status={status} size="sm" />
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="mt-2 flex items-start gap-2.5 rounded-[var(--radius-lg)] bg-background px-4 py-3">
            <img
              src={infoIcon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <p className="text-[12px] leading-[1.45]">
              This list only compares stock with each ingredient’s safe level.
              It doesn’t know about the busy weekend ahead, so check it again
              when suggestions come back.
            </p>
          </div>
        </SurfaceCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-3 p-6">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Plan without suggestions
            </h2>
            <p className="text-[13px] leading-normal text-muted-foreground">
              You can still buy what’s running low and log it as a normal
              purchase.
            </p>
            <Link
              to="/inventory/purchases/new"
              className={cn(buttonVariants(), 'h-[52px] w-full')}
            >
              New Purchase
            </Link>
            <Link
              to="/inventory/warehouse"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-11 w-full text-[13px]',
              )}
            >
              Open Warehouse
            </Link>
          </SurfaceCard>
          <SurfaceCard className="gap-2.5 p-6 lg:flex-1">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Last good forecast
            </h2>
            <p className="text-[13px]">{lastGoodForecast}</p>
            <p className="text-[12px] leading-normal text-muted-foreground">
              We don’t show older suggestions here because stock has changed
              since then.
            </p>
          </SurfaceCard>
        </div>
      </div>
    </div>
  )
}

export function RestockPage({
  offline,
  onRetry,
}: {
  offline: boolean
  onRetry: () => void
}) {
  return offline ? <Offline onRetry={onRetry} /> : <Suggestions />
}
