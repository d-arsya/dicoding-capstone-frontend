import { useState } from 'react'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { cn } from '#/lib/utils'
import chevronDownIcon from '../assets/chevron-down-select-16.svg'
import chevronUpIcon from '../assets/chevron-up-16.svg'
import { daysUntil, formatDay, formatNumber } from '../inventory-model'
import type { Batch, Ingredient } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { fmtDiff, fmtStock, resultOf, totalsOf } from './opname-model'
import type { OpnameSheet, SheetLine } from './opname-model'
import { useOpnameStore } from './opname-store'
import { sheetCrumbs } from './sheet-crumbs'

const columns = 'xl:grid-cols-[1.4fr_0.9fr_1.2fr_0.5fr_0.9fr_0.5fr]'

/** Oldest batch a loss would come off. */
function lossBatch(
  ingredient: Ingredient,
  batches: readonly Batch[],
): Batch | undefined {
  return batches
    .filter(
      (batch) =>
        batch.ingredientId === ingredient.id &&
        !batch.discarded &&
        batch.remaining > 0 &&
        daysUntil(batch.expDate) >= 0,
    )
    .sort((a, b) => a.expDate.localeCompare(b.expDate))[0]
}

function DiffText({
  line,
  ingredient,
}: {
  line: SheetLine
  ingredient: Ingredient
}) {
  const result = resultOf(line, ingredient)
  if (result.diff === null) {
    return <span className="text-[var(--text-disabled)]">—</span>
  }
  return (
    <span
      className={cn(
        result.kind === 'loss' && 'font-semibold text-danger-foreground',
        result.kind === 'gain' && 'font-semibold text-success-foreground',
        result.kind === 'match' && 'text-muted-foreground',
      )}
    >
      {fmtDiff(result.diff, ingredient.unit)}
    </span>
  )
}

function CountInput({
  line,
  ingredient,
  sheetId,
}: {
  line: SheetLine
  ingredient: Ingredient
  sheetId: string
}) {
  const setCounted = useOpnameStore((state) => state.setCounted)
  const empty = line.counted === ''
  return (
    <input
      aria-label={`Counted ${ingredient.name.toLowerCase()}`}
      inputMode="decimal"
      placeholder="Not counted"
      value={line.counted}
      onChange={(event) =>
        setCounted(sheetId, line.ingredientId, event.target.value)
      }
      className={cn(
        'h-10 w-full rounded-full bg-card px-[15px] text-[13px] font-semibold outline-none placeholder:font-normal placeholder:text-[var(--text-disabled)] focus:border-primary',
        empty
          ? 'border-[1.5px] border-dashed border-[var(--border-strong)]'
          : 'border border-[var(--border-strong)]',
      )}
    />
  )
}

function SheetRow({
  sheetId,
  line,
  ingredient,
  batches,
}: {
  sheetId: string
  line: SheetLine
  ingredient: Ingredient
  batches: readonly Batch[]
}) {
  const [open, setOpen] = useState(false)
  const result = resultOf(line, ingredient)
  const canExpand = result.kind === 'loss'
  const batch = canExpand ? lossBatch(ingredient, batches) : undefined
  const unit = ingredient.unit

  return (
    <div role="row" className="border-b border-border py-2 last:border-b-0">
      <div
        className={cn(
          'flex flex-col gap-2 xl:grid xl:items-center xl:gap-x-3',
          columns,
        )}
      >
        <p className="flex items-center gap-1.5 text-[13px] font-semibold">
          {ingredient.name}
          {line.flagged ? (
            <span className="text-[10px] font-bold text-danger-foreground">
              FLAGGED
            </span>
          ) : null}
        </p>
        <p
          className={cn(
            'text-[13px] xl:text-right',
            line.system < 0 && 'text-danger-foreground',
          )}
        >
          <span className="text-muted-foreground xl:hidden">System says </span>
          {fmtStock(line.system, unit)}
        </p>
        <div className="flex items-center gap-2 xl:contents">
          <div className="min-w-0 flex-1 xl:flex-none">
            <CountInput line={line} ingredient={ingredient} sheetId={sheetId} />
          </div>
          <p className="w-8 text-[13px] xl:w-auto">{unit}</p>
        </div>
        <p className="text-[13px] xl:text-right">
          <span className="text-muted-foreground xl:hidden">Difference </span>
          <DiffText line={line} ingredient={ingredient} />
        </p>
        <div className="hidden justify-end xl:flex">
          {canExpand ? (
            <button
              type="button"
              aria-label={`${open ? 'Hide' : 'Show'} batches for ${ingredient.name.toLowerCase()}`}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="flex size-9 items-center justify-center rounded-full bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
            >
              <img
                src={open ? chevronUpIcon : chevronDownIcon}
                alt=""
                width={16}
                height={16}
              />
            </button>
          ) : null}
        </div>
      </div>
      {canExpand ? (
        <div className="mt-1 xl:hidden">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="text-[12px] font-semibold underline outline-none"
          >
            {open ? 'Hide batches' : 'Show batches'}
          </button>
        </div>
      ) : null}
      {open && batch ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[var(--radius-lg)] bg-background px-3.5 py-2.5 text-[12px]">
          <span className="text-muted-foreground">1 batch</span>
          <span className="font-semibold">{batch.id}</span>
          <span>EXP {formatDay(batch.expDate)}</span>
          <span>
            {fmtStock(batch.remaining, unit)} {unit} in system
          </span>
          <span className="text-muted-foreground sm:ml-auto">
            The loss comes off this batch
          </span>
        </div>
      ) : null}
    </div>
  )
}

export function CountingView({ sheet }: { sheet: OpnameSheet }) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const setStatus = useOpnameStore((state) => state.setStatus)
  const [toast, setToast] = useState(false)

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const totals = totalsOf(sheet.lines, byId)
  const total = sheet.lines.length
  const remaining = total - totals.counted
  const share = total === 0 ? 0 : (totals.counted / total) * 100

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={sheetCrumbs(sheet.id)}
        title={sheet.id}
        titleAdornment={
          <>
            <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-info-soft px-2.5 text-[12px] font-semibold text-info-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-info"
              />
              Counting
            </span>
            <span className="hidden text-[13px] font-normal text-muted-foreground sm:inline">
              Snapshot taken {sheet.snapshotTime}
            </span>
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setToast(true)}>
              Save Draft
            </Button>
            <Button
              disabled={remaining > 0}
              onClick={() => setStatus(sheet.id, 'review')}
            >
              {remaining > 0
                ? `Count ${remaining} More to Continue`
                : 'Review Differences'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_340px]">
        <SurfaceCard className="gap-1 px-4 py-5 md:px-6">
          <div
            role="row"
            className={cn(
              'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
              columns,
            )}
          >
            <div role="columnheader">Ingredient</div>
            <div role="columnheader" className="text-right">
              System says
            </div>
            <div role="columnheader">Counted on shelf</div>
            <div role="columnheader">Unit</div>
            <div role="columnheader" className="text-right">
              Difference
            </div>
            <div role="columnheader" />
          </div>
          <div
            role="table"
            aria-label="Counting sheet"
            className="flex flex-col"
          >
            {sheet.lines.map((line) => {
              const ingredient = byId.get(line.ingredientId)
              return ingredient ? (
                <SheetRow
                  key={line.ingredientId}
                  sheetId={sheet.id}
                  line={line}
                  ingredient={ingredient}
                  batches={batches}
                />
              ) : null
            })}
          </div>
        </SurfaceCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-3 p-6">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Progress
            </h2>
            <p className="flex items-baseline gap-2">
              <span className="text-[40px] leading-[1.1] font-bold">
                {totals.counted}
              </span>
              <span className="text-[15px] text-muted-foreground">
                of {total} counted
              </span>
            </p>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={totals.counted}
              className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--primary-soft)]"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${share}%` }}
              />
            </div>
            <div className="flex justify-between pt-1 text-[13px]">
              <span className="text-muted-foreground">
                With a difference so far
              </span>
              <span className="font-semibold">
                {formatNumber(totals.withDifference)}
              </span>
            </div>
          </SurfaceCard>
          <SurfaceCard className="gap-2.5 p-6 lg:flex-1">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Counting tips
            </h2>
            <p className="text-[13px] leading-[1.5]">
              · Count what’s really on the shelf, not what the system says
            </p>
            <p className="text-[13px] leading-[1.5]">
              · Open packs count by weight or volume
            </p>
            <p className="text-[13px] leading-[1.5]">
              · Leave expired items out. They’re logged separately.
            </p>
            <p className="text-[12px] text-muted-foreground">
              Your numbers save automatically every few seconds.
            </p>
          </SurfaceCard>
        </div>
      </div>

      <FloatingToast
        open={toast}
        title="Draft saved"
        description={`${totals.counted} of ${total} ingredients counted. Pick it up again from Stock Opname.`}
        onDismiss={() => setToast(false)}
      />
    </div>
  )
}
