import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { PillTabs } from '#/components/ui/tabs'
import { cn } from '#/lib/utils'
import alertIcon from '../assets/alert-24.svg'
import infoIcon from '../assets/info-18.svg'
import { ExpChip, StatusChip } from '../components/status-chips'
import {
  TODAY,
  daysUntil,
  formatDate,
  formatDay,
  formatNumber,
  formatQty,
  statusOf,
  stockOf,
} from '../inventory-model'
import type { Batch, Ingredient } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import {
  commonReasons,
  parmesanEvents,
  usageLog,
  usedUpAt,
  whereItShows,
} from './warehouse-fixtures'
import type { UsageEntry } from './warehouse-fixtures'

type Period = 'today' | '7days'

const batchColumns = 'md:grid-cols-[0.6fr_1.1fr_1.3fr_1.5fr_2fr_1.4fr]'
const usageColumns = 'md:grid-cols-[0.8fr_1fr_1.6fr_0.8fr_2.6fr]'

function NotFound() {
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Warehouse', to: '/inventory/warehouse' },
        ]}
        title="Ingredient not found"
      />
      <p className="text-[13px] text-muted-foreground">
        This ingredient doesn’t exist.{' '}
        <Link to="/inventory/warehouse" className="font-semibold underline">
          Back to the warehouse
        </Link>
      </p>
    </div>
  )
}

function HeaderStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="text-[22px] leading-none font-bold">{value}</p>
    </div>
  )
}

function InfoNote({ children }: { children: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-[var(--radius-xl)] bg-info-soft px-4 py-3">
      <img
        src={infoIcon}
        alt=""
        width={18}
        height={18}
        className="mt-px shrink-0"
      />
      <p className="text-[12px] leading-[1.45] text-info-foreground">
        {children}
      </p>
    </div>
  )
}

function BatchOrder({ n, active }: { n: number; active: boolean }) {
  return (
    <span
      className={cn(
        'flex size-7 items-center justify-center rounded-full text-[12px] font-bold',
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground',
      )}
    >
      {n}
    </span>
  )
}

function BatchStatus({ batch, active }: { batch: Batch; active: boolean }) {
  if (daysUntil(batch.expDate) < 0) {
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-danger-soft px-2.5 text-[12px] font-semibold text-danger-foreground">
        Expired · not used
      </span>
    )
  }
  if (batch.remaining <= 0) {
    const at = usedUpAt[batch.id]
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-[12px] font-semibold">
        {at ? `Used up at ${at}` : 'Used up'}
      </span>
    )
  }
  if (active) {
    return (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-info-soft px-2.5 text-[12px] font-semibold text-info-foreground">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-info" />
        Using now
      </span>
    )
  }
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-[12px] font-semibold text-muted-foreground">
      Waiting
    </span>
  )
}

function BatchesCard({
  ingredient,
  batches,
  purchaseDates,
}: {
  ingredient: Ingredient
  batches: readonly Batch[]
  purchaseDates: ReadonlyMap<string, string>
}) {
  const sorted = batches
    .filter((batch) => batch.ingredientId === ingredient.id && !batch.discarded)
    .sort((a, b) => a.expDate.localeCompare(b.expDate))
  const activeId = sorted.find(
    (batch) => batch.remaining > 0 && daysUntil(batch.expDate) >= 0,
  )?.id

  return (
    <SurfaceCard className="gap-2.5 px-5 py-5 md:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-[18px] leading-[1.3] font-semibold">
          Batches · used in order of EXP date
        </h2>
        <p className="text-[12px] text-muted-foreground">
          Expired batches are never used
        </p>
      </div>
      <div role="table" aria-label="Batches" className="flex flex-col">
        <div
          role="row"
          className={cn(
            'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid',
            batchColumns,
          )}
        >
          <div role="columnheader">Order</div>
          <div role="columnheader">Batch</div>
          <div role="columnheader">From purchase</div>
          <div role="columnheader">EXP date</div>
          <div role="columnheader">Remaining</div>
          <div role="columnheader" className="pl-6">
            Status
          </div>
        </div>
        {sorted.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted-foreground">
            No batches yet. Log a purchase to add stock.
          </p>
        ) : (
          sorted.map((batch, index) => {
            const active = batch.id === activeId
            const share = Math.max(
              0,
              Math.min(1, batch.remaining / batch.quantity),
            )
            const purchaseDate = batch.purchaseId
              ? purchaseDates.get(batch.purchaseId)
              : undefined
            const from = batch.purchaseId
              ? `${batch.purchaseId} · ${
                  purchaseDate === TODAY
                    ? 'today'
                    : purchaseDate
                      ? formatDay(purchaseDate)
                      : ''
                }`
              : 'Before purchase log'
            const remaining = `${formatNumber(batch.remaining)} of ${formatNumber(batch.quantity)} ${ingredient.unit}`
            return (
              <div
                key={batch.id}
                role="row"
                className={cn(
                  'border-b border-border py-3.5 last:border-b-0 md:px-2',
                  active && 'bg-background',
                )}
              >
                <div
                  className={cn(
                    'hidden items-center gap-x-3 text-[13px] md:grid',
                    batchColumns,
                  )}
                >
                  <BatchOrder n={index + 1} active={active} />
                  <span
                    className={cn(
                      active ? 'font-semibold' : 'text-muted-foreground',
                    )}
                  >
                    {batch.id}
                  </span>
                  <span className={cn(!active && 'text-muted-foreground')}>
                    {from}
                  </span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    {formatDate(batch.expDate)}
                    {active ? <ExpChip expDate={batch.expDate} /> : null}
                  </span>
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--primary-soft)] lg:w-32"
                      role="img"
                      aria-label={`${remaining} left`}
                    >
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${share * 100}%` }}
                      />
                    </span>
                    <span
                      className={cn(
                        'text-[13px]',
                        active ? 'font-semibold' : 'text-muted-foreground',
                      )}
                    >
                      {remaining}
                    </span>
                  </span>
                  <span className="pl-6">
                    <BatchStatus batch={batch} active={active} />
                  </span>
                </div>
                <div className="flex flex-col gap-2 md:hidden">
                  <div className="flex items-center gap-2.5">
                    <BatchOrder n={index + 1} active={active} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[13px] font-semibold">
                        {batch.id}
                      </span>
                      <span className="text-[12px] text-muted-foreground">
                        {from}
                      </span>
                    </div>
                    <BatchStatus batch={batch} active={active} />
                  </div>
                  <p className="flex flex-wrap items-center gap-2 text-[12px]">
                    EXP {formatDate(batch.expDate)}
                    {active ? <ExpChip expDate={batch.expDate} /> : null}
                    <span className="ml-auto font-semibold">{remaining}</span>
                  </p>
                  <span
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--primary-soft)]"
                    role="img"
                    aria-label={`${remaining} left`}
                  >
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${share * 100}%` }}
                    />
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </SurfaceCard>
  )
}

function UsageCard({
  entries,
  unit,
  note,
}: {
  entries: readonly UsageEntry[]
  unit: Ingredient['unit']
  note: string | null
}) {
  const [period, setPeriod] = useState<Period>('today')
  const shown = entries.filter(
    (entry) => period === '7days' || entry.date === TODAY,
  )
  const showDates = period === '7days'

  return (
    <SurfaceCard className="gap-2.5 px-5 py-5 md:px-6 lg:flex-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] leading-[1.3] font-semibold">
          Usage log · {period === 'today' ? 'today' : 'last 7 days'}
        </h2>
        <PillTabs
          aria-label="Usage period"
          value={period}
          onValueChange={(value) => setPeriod(value as Period)}
          items={[
            { label: 'Today', value: 'today' },
            { label: '7 days', value: '7days' },
          ]}
        />
      </div>
      <div role="table" aria-label="Usage log" className="flex flex-col">
        <div
          role="row"
          className={cn(
            'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid',
            usageColumns,
          )}
        >
          <div role="columnheader">Time</div>
          <div role="columnheader">Order</div>
          <div role="columnheader">Menu item</div>
          <div role="columnheader" className="text-right">
            Taken
          </div>
          <div role="columnheader" className="pl-8">
            From batch
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted-foreground">
            Nothing was taken from this ingredient{' '}
            {period === 'today' ? 'today' : 'in the last 7 days'}.
          </p>
        ) : (
          shown.map((entry) => {
            const when = showDates
              ? `${formatDay(entry.date)} · ${entry.time}`
              : entry.time
            const chips = (
              <span className="flex flex-wrap items-center gap-1.5">
                {entry.batches.map((part, index) => (
                  <span key={part.batchId} className="contents">
                    {index > 0 ? <span className="text-[12px]">+</span> : null}
                    <span
                      className={cn(
                        'inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap',
                        entry.highlight ? 'bg-card' : 'bg-muted',
                      )}
                    >
                      {part.batchId} · {formatNumber(part.quantity)}
                      {part.usedUp ? ' (used up)' : ''}
                    </span>
                  </span>
                ))}
              </span>
            )
            return (
              <div
                key={`${entry.date}-${entry.order}`}
                role="row"
                className={cn(
                  'border-b border-border py-3 last:border-b-0 md:px-2',
                  entry.highlight && 'bg-warning-soft',
                )}
              >
                <div
                  className={cn(
                    'hidden items-center gap-x-3 text-[13px] md:grid',
                    usageColumns,
                  )}
                >
                  <span className="whitespace-nowrap">{when}</span>
                  <span className="font-semibold">{entry.order}</span>
                  <span>{entry.item}</span>
                  <span className="text-right">
                    {formatQty(entry.taken, unit)}
                  </span>
                  <span className="pl-8">{chips}</span>
                </div>
                <div className="flex flex-col gap-1.5 md:hidden">
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="font-semibold">
                      {entry.order}{' '}
                      <span className="font-normal text-muted-foreground">
                        · {when}
                      </span>
                    </span>
                    <span>{formatQty(entry.taken, unit)}</span>
                  </div>
                  <p className="text-[13px]">{entry.item}</p>
                  {chips}
                </div>
              </div>
            )
          })
        )}
      </div>
      {note ? <InfoNote>{note}</InfoNote> : null}
    </SurfaceCard>
  )
}

function BelowZeroView({
  ingredient,
  quantity,
}: {
  ingredient: Ingredient
  quantity: number
}) {
  const stock = formatQty(quantity, ingredient.unit)
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Warehouse', to: '/inventory/warehouse' },
          { label: ingredient.name },
        ]}
        title={ingredient.name}
        titleAdornment={
          <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-danger-soft px-2.5 text-[12px] font-semibold whitespace-nowrap text-danger-foreground">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-destructive"
            />
            Flagged for Stock Opname
          </span>
        }
        actions={
          <>
            <Link
              to="/inventory/purchases/new"
              className={buttonVariants({ variant: 'outline' })}
            >
              Log a Purchase
            </Link>
            <Link to="/inventory/stock-opname" className={buttonVariants()}>
              Count It Now
            </Link>
          </>
        }
      />

      <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] bg-danger-soft px-5 py-5 sm:flex-row sm:items-center sm:gap-4 md:px-6">
        <div className="flex flex-1 items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-card">
            <img src={alertIcon} alt="" width={24} height={24} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-[18px] leading-[1.3] font-semibold text-danger-foreground">
              Parmesan went below zero at 13:52
            </p>
            <p className="text-[13px] leading-[1.5]">
              Order #FH-27905 (Truffle Fries ×3) needed 0.03 kg, but the system
              showed none left. The sale went through, so stock now reads{' '}
              {stock}. Count what’s on the shelf to correct it.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-0.5 text-danger-foreground sm:items-end">
          <p className="text-[11px] font-medium">In stock</p>
          <p className="text-[32px] leading-[1.1] font-bold whitespace-nowrap md:text-[40px]">
            {stock}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_420px]">
        <SurfaceCard className="gap-3 px-5 py-6 md:px-7">
          <h2 className="text-[18px] leading-[1.3] font-semibold">
            What happened
          </h2>
          <div
            role="table"
            aria-label="What happened"
            className="flex flex-col"
          >
            <div
              role="row"
              className="hidden grid-cols-[0.7fr_2.6fr_0.9fr_0.9fr] gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground md:grid"
            >
              <div role="columnheader" className="pl-3">
                Time
              </div>
              <div role="columnheader">Event</div>
              <div role="columnheader" className="text-right">
                Change
              </div>
              <div role="columnheader" className="pr-3 text-right">
                Stock after
              </div>
            </div>
            {parmesanEvents.map((event) => (
              <div
                key={event.time}
                role="row"
                className={cn(
                  'border-b border-border py-3.5 last:border-b-0',
                  event.flagged && 'bg-danger-soft',
                )}
              >
                <div className="hidden grid-cols-[0.7fr_2.6fr_0.9fr_0.9fr] items-center gap-x-3 text-[13px] md:grid">
                  <span className="pl-3">{event.time}</span>
                  <span>
                    {event.order ? (
                      <span className="font-semibold">{event.order}</span>
                    ) : null}
                    {event.text}
                    {event.alert ? (
                      <span className="font-semibold text-danger-foreground">
                        {event.alert}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'text-right',
                      !event.change && 'text-muted-foreground',
                    )}
                  >
                    {event.change ?? '—'}
                  </span>
                  <span
                    className={cn(
                      'pr-3 text-right',
                      event.flagged && 'font-bold text-danger-foreground',
                    )}
                  >
                    {event.after}
                  </span>
                </div>
                <div className="flex flex-col gap-1 px-1 md:hidden">
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="text-muted-foreground">{event.time}</span>
                    <span
                      className={cn(
                        'font-semibold',
                        event.flagged && 'text-danger-foreground',
                      )}
                    >
                      {event.change ?? '—'} → {event.after}
                    </span>
                  </div>
                  <p className="text-[13px]">
                    {event.order ? (
                      <span className="font-semibold">{event.order}</span>
                    ) : null}
                    {event.text}
                    {event.alert ? (
                      <span className="font-semibold text-danger-foreground">
                        {event.alert}
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <InfoNote>
            Sales never stop because of stock numbers. When the system runs
            short, it records a negative balance and asks for a count, so the
            real shelf amount can be fixed in Stock Opname.
          </InfoNote>
        </SurfaceCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-3 p-6">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Common reasons
            </h2>
            {commonReasons.map((reason) => (
              <p key={reason} className="text-[13px] leading-[1.5]">
                · {reason}
              </p>
            ))}
          </SurfaceCard>
          <SurfaceCard className="gap-3 p-6 lg:flex-1">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Where this shows
            </h2>
            {whereItShows.map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    item.tone === 'red' ? 'bg-destructive' : 'bg-warning',
                  )}
                />
                <p className="text-[13px]">{item.label}</p>
              </div>
            ))}
          </SurfaceCard>
        </div>
      </div>
    </div>
  )
}

export function IngredientDetailPage({
  ingredientId,
}: {
  ingredientId: string
}) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const purchases = useInventoryStore((state) => state.purchases)

  const ingredient = ingredients.find((entry) => entry.id === ingredientId)
  if (!ingredient) return <NotFound />

  const stock = stockOf(ingredient, batches)
  const status = statusOf(stock, ingredient.safeLevel)
  if (status === 'below-zero') {
    return <BelowZeroView ingredient={ingredient} quantity={stock} />
  }

  const purchaseDates = new Map(
    purchases.map((purchase) => [purchase.id, purchase.date]),
  )
  const entries = usageLog.filter(
    (entry) => entry.ingredientId === ingredient.id,
  )
  const usedToday = entries
    .filter((entry) => entry.date === TODAY)
    .reduce((sum, entry) => sum + entry.taken, 0)
  const crossBatch = entries.find((entry) => entry.highlight)
  const note = crossBatch
    ? `Order ${crossBatch.order} needed ${formatQty(crossBatch.taken, ingredient.unit)}. The older batch only had ${formatQty(crossBatch.batches[0]?.quantity ?? 0, ingredient.unit)} left, so the rest came from the next batch by EXP date.`
    : null

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Warehouse', to: '/inventory/warehouse' },
          { label: ingredient.name },
        ]}
        title={ingredient.name}
        titleAdornment={<StatusChip status={status} />}
        actions={
          <div className="flex gap-6 sm:gap-8">
            <HeaderStat
              label="In stock"
              value={formatQty(stock, ingredient.unit)}
            />
            <HeaderStat
              label="Safe level"
              value={formatQty(ingredient.safeLevel, ingredient.unit)}
            />
            <HeaderStat
              label="Used today"
              value={formatQty(usedToday, ingredient.unit)}
            />
          </div>
        }
      />
      <BatchesCard
        ingredient={ingredient}
        batches={batches}
        purchaseDates={purchaseDates}
      />
      <UsageCard entries={entries} unit={ingredient.unit} note={note} />
    </div>
  )
}
