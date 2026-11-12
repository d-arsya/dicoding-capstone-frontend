import { useState } from 'react'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import refreshIcon from '../assets/refresh-18.svg'
import { StatTile } from '../components/stat-tile'
import { ExpChip } from '../components/status-chips'
import {
  EXP_WARNING_DAYS,
  daysUntil,
  expLabel,
  formatDate,
  formatDay,
  formatQty,
} from '../inventory-model'
import type { Batch, Ingredient } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { DiscardDialog } from './discard-dialog'
import { checkSchedule, howItWorks, menuItemsUsing } from './expiry-fixtures'

interface Entry {
  batch: Batch
  ingredient: Ingredient
  /** The batch FEFO picks next for its ingredient. */
  usedFirst: boolean
}

interface ToastState {
  title: string
  description: string
  undo?: () => void
}

const columns = 'xl:grid-cols-[1.6fr_1fr_1fr_0.9fr_1fr_1.5fr]'

function value(batch: Batch) {
  return Math.round(batch.remaining * batch.costPerUnit)
}

function joinNames(names: readonly string[]) {
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : (names[0] ?? '')
}

function SectionTitle({
  tone,
  children,
}: {
  tone: 'danger' | 'warning'
  children: string
}) {
  return (
    <h2
      className={cn(
        'flex items-center gap-2 text-[15px] font-semibold',
        tone === 'danger'
          ? 'text-danger-foreground'
          : 'text-warning-foreground',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          tone === 'danger' ? 'bg-destructive' : 'bg-warning',
        )}
      />
      {children}
    </h2>
  )
}

function ExpiredRow({
  entry,
  onDiscard,
}: {
  entry: Entry
  onDiscard: () => void
}) {
  const { batch, ingredient } = entry
  return (
    <div className="rounded-[var(--radius-lg)] bg-danger-soft px-3.5 py-3">
      <div
        className={cn(
          'flex flex-col gap-2 xl:grid xl:items-center xl:gap-x-3',
          columns,
        )}
      >
        <div className="flex flex-col gap-0.5">
          <p className="text-[13px] font-semibold">{ingredient.name}</p>
          <p className="text-[12px] text-danger-foreground">{batch.id}</p>
        </div>
        <p className="text-[13px]">
          <span className="text-muted-foreground xl:hidden">EXP </span>
          {formatDate(batch.expDate)}
        </p>
        <p className="text-[13px] font-semibold text-danger-foreground">
          {expLabel(batch.expDate)}
        </p>
        <p className="text-[13px]">
          {formatQty(batch.remaining, ingredient.unit)}
        </p>
        <p className="text-[13px]">{formatRupiah(value(batch))}</p>
        <div className="flex xl:justify-end">
          <Button
            variant="destructive"
            size="sm"
            className="h-9 px-4"
            onClick={onDiscard}
          >
            Discard &amp; Log
          </Button>
        </div>
      </div>
    </div>
  )
}

function WarningRow({
  entry,
  onUseFirst,
  onDiscard,
}: {
  entry: Entry
  onUseFirst: () => void
  onDiscard: () => void
}) {
  const { batch, ingredient, usedFirst } = entry
  const flagged = batch.useFirst
  return (
    <div
      className={cn(
        'border-b border-border px-3.5 py-2.5 last:border-b-0',
        flagged && 'rounded-[var(--radius-lg)] border-b-0 bg-success-soft',
      )}
    >
      <div
        className={cn(
          'flex flex-col gap-2 xl:grid xl:items-center xl:gap-x-3',
          columns,
        )}
      >
        <div className="flex flex-col gap-0.5">
          <p className="text-[13px] font-semibold">{ingredient.name}</p>
          <p className="text-[12px] text-muted-foreground">
            {batch.id}
            {usedFirst ? ' · used first' : ''}
          </p>
        </div>
        <p className="text-[13px]">
          <span className="text-muted-foreground xl:hidden">EXP </span>
          {formatDate(batch.expDate)}
        </p>
        <div>
          <ExpChip expDate={batch.expDate} className="h-6 px-2.5 text-[12px]" />
        </div>
        <p className="text-[13px]">
          {formatQty(batch.remaining, ingredient.unit)}
        </p>
        <p className="text-[13px]">{formatRupiah(value(batch))}</p>
        <div className="flex flex-wrap gap-2 xl:justify-end">
          {flagged ? (
            <span className="flex h-6 items-center rounded-full bg-card px-2.5 text-[12px] font-semibold text-success-foreground">
              Use first · on
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-4"
              onClick={onUseFirst}
            >
              Use First
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-4 text-danger-foreground"
            onClick={onDiscard}
          >
            Discard
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ExpiryPage() {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const discardBatch = useInventoryStore((state) => state.discardBatch)
  const setUseFirst = useInventoryStore((state) => state.setUseFirst)
  const [discarding, setDiscarding] = useState<Entry | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const live = batches
    .filter((batch) => !batch.discarded && batch.remaining > 0)
    .sort((a, b) => a.expDate.localeCompare(b.expDate))
  const firstOfIngredient = new Map<string, string>()
  for (const batch of live) {
    if (
      daysUntil(batch.expDate) >= 0 &&
      !firstOfIngredient.has(batch.ingredientId)
    ) {
      firstOfIngredient.set(batch.ingredientId, batch.id)
    }
  }
  const entries = live
    .map((batch): Entry | null => {
      const ingredient = byId.get(batch.ingredientId)
      return ingredient
        ? {
            batch,
            ingredient,
            usedFirst: firstOfIngredient.get(batch.ingredientId) === batch.id,
          }
        : null
    })
    .filter((entry): entry is Entry => entry !== null)

  const expired = entries.filter((entry) => daysUntil(entry.batch.expDate) < 0)
  const warning = entries.filter((entry) => {
    const days = daysUntil(entry.batch.expDate)
    return days >= 0 && days <= EXP_WARNING_DAYS
  })
  const atRisk = [...expired, ...warning].reduce(
    (sum, entry) => sum + value(entry.batch),
    0,
  )
  const batchWord = (count: number) => (count === 1 ? 'batch' : 'batches')

  const markUseFirst = (entry: Entry) => {
    const { batch, ingredient } = entry
    setUseFirst(batch.id, true)
    const menu = menuItemsUsing[ingredient.id] ?? [
      `Menu items with ${ingredient.name.toLowerCase()}`,
    ]
    setToast({
      title: `${ingredient.name} set to Use First`,
      description: `${joinNames(menu)} ${menu.length > 1 ? 'are' : 'is'} now Chef’s ${menu.length > 1 ? 'picks' : 'pick'} until ${formatDay(batch.expDate)}.`,
      undo: () => {
        setUseFirst(batch.id, false)
        setToast(null)
      },
    })
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[{ label: 'Inventory' }, { label: 'EXP check' }]}
        title="Expiry check"
        actions={
          <>
            <p className="text-[12px] text-muted-foreground">
              {checkSchedule} · last run today
            </p>
            <Button
              variant="outline"
              className="gap-2 pl-5"
              onClick={() =>
                setToast({
                  title: 'Expiry check finished',
                  description: `${expired.length} expired and ${warning.length} expiring ${batchWord(warning.length)} found.`,
                })
              }
            >
              <img src={refreshIcon} alt="" width={18} height={18} />
              Check Now
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          dotClassName="bg-destructive"
          label="Expired · out of use"
          value={`${expired.length} ${batchWord(expired.length)}`}
        />
        <StatTile
          dotClassName="bg-warning"
          label={`Expires in ${EXP_WARNING_DAYS} days or less`}
          value={`${warning.length} ${batchWord(warning.length)}`}
        />
        <StatTile label="Value at risk" value={formatRupiah(atRisk)} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_388px]">
        <SurfaceCard className="gap-2.5 px-4 py-5 md:px-6">
          <div className="pt-1">
            <SectionTitle tone="danger">
              Expired · removed from FEFO
            </SectionTitle>
          </div>
          {expired.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] bg-background px-3.5 py-3 text-[13px] text-muted-foreground">
              No expired batches. Nothing to discard.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {expired.map((entry) => (
                <ExpiredRow
                  key={entry.batch.id}
                  entry={entry}
                  onDiscard={() => setDiscarding(entry)}
                />
              ))}
            </div>
          )}

          <div className="pt-3">
            <SectionTitle tone="warning">
              Expires in 7 days or less
            </SectionTitle>
          </div>
          <div
            className={cn(
              'hidden gap-x-3 border-b border-border px-3.5 pt-1.5 pb-[7px] text-[11px] font-medium text-muted-foreground xl:grid',
              columns,
            )}
          >
            <p>Ingredient · batch</p>
            <p>EXP date</p>
            <p>Time left</p>
            <p>Remaining</p>
            <p>Value</p>
            <p />
          </div>
          {warning.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] bg-background px-3.5 py-3 text-[13px] text-muted-foreground">
              Nothing expires in the next {EXP_WARNING_DAYS} days.
            </p>
          ) : (
            <div className="flex flex-col">
              {warning.map((entry) => (
                <WarningRow
                  key={entry.batch.id}
                  entry={entry}
                  onUseFirst={() => markUseFirst(entry)}
                  onDiscard={() => setDiscarding(entry)}
                />
              ))}
            </div>
          )}
          <p className="text-[12px] text-muted-foreground">
            Batches with more than {EXP_WARNING_DAYS} days left are Safe and
            don’t appear here.
          </p>
        </SurfaceCard>

        <SurfaceCard className="gap-3.5 p-6">
          <h2 className="text-[18px] leading-[1.3] font-semibold">
            How the check works
          </h2>
          {howItWorks.map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={cn('mt-1 size-3 shrink-0 rounded-full', item.tone)}
              />
              <div className="flex flex-col gap-0.5">
                <p className="text-[13px] font-semibold">{item.title}</p>
                <p className="text-[12px] text-muted-foreground">{item.text}</p>
              </div>
            </div>
          ))}
          <hr className="border-border" />
          <p className="text-[13px] font-semibold">What the buttons do</p>
          <p className="text-[12px] leading-normal">
            <strong>Use First</strong> tags menu items that use this ingredient
            as Chef’s pick and tells cashiers to suggest them.
          </p>
          <p className="text-[12px] leading-normal">
            <strong>Discard</strong> removes the batch through Stock Opname with
            the reason Expired, so the loss shows in reports.
          </p>
          <p className="text-[12px] text-muted-foreground">
            This list also appears on the owner dashboard under EXP warnings.
          </p>
        </SurfaceCard>
      </div>

      <DiscardDialog
        target={discarding}
        onClose={() => setDiscarding(null)}
        onConfirm={(batchId, amount, note) => {
          if (!discarding) return
          const { batch, ingredient } = discarding
          discardBatch(batchId, amount, note)
          setDiscarding(null)
          setToast({
            title: `${ingredient.name} discarded`,
            description: `${formatRupiah(Math.round(amount * batch.costPerUnit))} loss logged in Stock Opname.`,
          })
        }}
      />

      <FloatingToast
        open={toast !== null}
        title={toast?.title ?? ''}
        description={toast?.description}
        autoHideMs={toast?.undo ? 8000 : 5000}
        onDismiss={() => setToast(null)}
        action={
          toast?.undo ? (
            <button
              type="button"
              onClick={toast.undo}
              className="flex h-8 shrink-0 items-center justify-center rounded-full bg-muted px-3 text-[12px] font-semibold outline-none hover:bg-[var(--border)] focus-visible:ring-3 focus-visible:ring-ring/25"
            >
              Undo
            </button>
          ) : undefined
        }
      />
    </div>
  )
}
