import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button, buttonVariants } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import infoIcon from '../assets/info-18.svg'
import { TODAY, formatNumber, formatQty } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { buildPlan, formatPlanQty, roundToPacks } from './restock-model'
import { defaultSafety, packs } from './restock-fixtures'
import { useRestockStore } from './restock-store'

interface DraftLine {
  ingredientId: string
  suggested: number
}

const columns = 'xl:grid-cols-[1.3fr_0.9fr_1fr_0.8fr_1.1fr_1.4fr]'

export function DraftsPage() {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const setPrefill = useInventoryStore((state) => state.setPurchasePrefill)
  const selection = useRestockStore((state) => state.selection)
  const navigate = useNavigate()

  // Opened without ticking anything: fall back to the default 7-day plan.
  const items: DraftLine[] =
    selection?.map((item) => ({ ...item })) ??
    buildPlan(ingredients, batches, 7, defaultSafety)
      .filter((row) => row.toBuy > 0)
      .map((row) => ({ ingredientId: row.ingredient.id, suggested: row.toBuy }))

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  // Biggest estimated draft first; sorted on the estimate so editing a
  // quantity never reorders the tabs.
  const estimateBySupplier = new Map<string, number>()
  for (const item of items) {
    const supplier = packs[item.ingredientId]?.supplier ?? 'Other'
    estimateBySupplier.set(
      supplier,
      (estimateBySupplier.get(supplier) ?? 0) +
        item.suggested * (byId.get(item.ingredientId)?.costPerUnit ?? 0),
    )
  }
  const supplierNames = [...estimateBySupplier.keys()].sort(
    (a, b) =>
      (estimateBySupplier.get(b) ?? 0) - (estimateBySupplier.get(a) ?? 0),
  )

  const [active, setActive] = useState(supplierNames[0] ?? '')
  const [quantities, setQuantities] = useState<Record<string, string>>({})
  const [expDates, setExpDates] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<{
    title: string
    description: string
  } | null>(null)
  const [saved, setSaved] = useState(false)

  const qtyOf = (item: DraftLine) =>
    quantities[item.ingredientId] ??
    formatNumber(roundToPacks(item.ingredientId, item.suggested))
  const amountOf = (item: DraftLine) => {
    const value = Number(qtyOf(item).replace(',', '.'))
    return Number.isFinite(value) && value > 0 ? value : 0
  }
  const priceOf = (item: DraftLine) =>
    Math.round(amountOf(item) * (byId.get(item.ingredientId)?.costPerUnit ?? 0))

  const linesFor = (supplier: string) =>
    items.filter(
      (item) => (packs[item.ingredientId]?.supplier ?? 'Other') === supplier,
    )
  const totalFor = (supplier: string) =>
    linesFor(supplier).reduce((sum, item) => sum + priceOf(item), 0)

  const grandTotal = supplierNames.reduce(
    (sum, supplier) => sum + totalFor(supplier),
    0,
  )
  const estimate = items.reduce(
    (sum, item) =>
      sum + item.suggested * (byId.get(item.ingredientId)?.costPerUnit ?? 0),
    0,
  )
  const overEstimate = Math.round(grandTotal - estimate)

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
        <PageHeader
          crumbs={[
            { label: 'Inventory' },
            { label: 'Restock suggestions', to: '/inventory/restock' },
            { label: 'Draft purchases' },
          ]}
          title="Draft purchases"
        />
        <p className="text-[13px] text-muted-foreground">
          Nothing needs buying right now.{' '}
          <Link to="/inventory/restock" className="font-semibold underline">
            Back to suggestions
          </Link>
        </p>
      </div>
    )
  }

  const current = supplierNames.includes(active) ? active : supplierNames[0]
  const lines = linesFor(current)
  const canReceive = lines.every(
    (item) => (expDates[item.ingredientId] ?? '') !== '',
  )

  const receive = () => {
    setPrefill({
      supplier: current,
      date: TODAY,
      receipt: '',
      lines: lines.map((item) => ({
        ingredientId: item.ingredientId,
        quantity: amountOf(item),
        total: priceOf(item),
        expDate: expDates[item.ingredientId] ?? '',
      })),
    })
    void navigate({ to: '/inventory/purchases/new' })
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Restock suggestions', to: '/inventory/restock' },
          { label: 'Draft purchases' },
        ]}
        title="Draft purchases"
        actions={
          <>
            <Link
              to="/inventory/restock"
              className={buttonVariants({ variant: 'outline' })}
            >
              Back to Suggestions
            </Link>
            <Button
              disabled={saved}
              onClick={() => {
                setSaved(true)
                setToast({
                  title: `${supplierNames.length} drafts saved`,
                  description:
                    'Stock only goes up once a draft is received with its EXP dates.',
                })
              }}
            >
              {saved ? 'Drafts Saved' : `Save ${supplierNames.length} Drafts`}
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2.5 rounded-[var(--radius-xl)] bg-info-soft px-4 py-3">
        <img
          src={infoIcon}
          alt=""
          width={18}
          height={18}
          className="shrink-0"
        />
        <p className="text-[13px] leading-[1.45] text-info-foreground">
          We split the {items.length} suggested ingredients by each one’s usual
          supplier and rounded up to pack sizes. Stock only goes up when a draft
          is received and its EXP dates are filled in.
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_428px]">
        <SurfaceCard className="gap-3.5 px-4 py-5 md:px-6">
          <div
            role="tablist"
            aria-label="Suppliers"
            className="flex flex-wrap gap-2"
          >
            {supplierNames.map((supplier) => (
              <button
                key={supplier}
                type="button"
                role="tab"
                aria-selected={supplier === current}
                onClick={() => setActive(supplier)}
                className={cn(
                  'h-10 rounded-full border px-4 text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
                  supplier === current
                    ? 'border-primary bg-primary font-semibold text-primary-foreground'
                    : 'border-border bg-card font-medium hover:bg-muted',
                )}
              >
                {supplier} · {linesFor(supplier).length}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              {current}
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Draft · not received yet
            </p>
          </div>

          <div
            role="row"
            className={cn(
              'hidden gap-x-2.5 border-b border-border pt-1.5 pb-[7px] text-[11px] font-medium text-muted-foreground xl:grid',
              columns,
            )}
          >
            <span>Ingredient</span>
            <span>Suggested</span>
            <span>Order qty</span>
            <span>Unit</span>
            <span>Est. price</span>
            <span>EXP date</span>
          </div>
          <div
            role="table"
            aria-label={`${current} draft`}
            className="flex flex-col"
          >
            {lines.map((item) => {
              const ingredient = byId.get(item.ingredientId)
              const pack = packs[item.ingredientId]
              const name = ingredient?.name ?? item.ingredientId
              const unit = ingredient?.unit ?? 'kg'
              return (
                <div
                  key={item.ingredientId}
                  role="row"
                  className="border-b border-border py-3 last:border-b-0"
                >
                  <div
                    className={cn(
                      'flex flex-col gap-2.5 xl:grid xl:items-center xl:gap-x-2.5',
                      columns,
                    )}
                  >
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[13px] font-semibold">{name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {pack?.label}
                      </p>
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                      <span className="xl:hidden">Suggested </span>
                      {formatPlanQty(item.suggested, unit)}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 xl:contents">
                      <input
                        aria-label={`Order quantity, ${name.toLowerCase()}`}
                        inputMode="decimal"
                        value={qtyOf(item)}
                        onChange={(event) => {
                          setSaved(false)
                          setQuantities((state) => ({
                            ...state,
                            [item.ingredientId]: event.target.value,
                          }))
                        }}
                        className="h-10 w-full rounded-full border border-[var(--border-strong)] bg-card px-[15px] text-[13px] font-semibold outline-none focus:border-primary"
                      />
                      <span className="flex h-10 items-center rounded-full bg-muted px-3.5 text-[13px]">
                        {unit}
                      </span>
                    </div>
                    <p className="text-[13px]">
                      <span className="text-muted-foreground xl:hidden">
                        Est.{' '}
                      </span>
                      {formatRupiah(priceOf(item))}
                    </p>
                    <input
                      type="date"
                      aria-label={`EXP date, ${name.toLowerCase()}`}
                      min={TODAY}
                      value={expDates[item.ingredientId] ?? ''}
                      onChange={(event) =>
                        setExpDates((state) => ({
                          ...state,
                          [item.ingredientId]: event.target.value,
                        }))
                      }
                      className={cn(
                        'h-10 w-full rounded-full bg-card px-[15px] text-[13px] outline-none focus:border-primary',
                        expDates[item.ingredientId]
                          ? 'border border-[var(--border-strong)]'
                          : 'border-[1.5px] border-dashed border-[var(--border-strong)] text-muted-foreground',
                      )}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3 border-t border-dashed border-[var(--border-strong)] pt-[15px]">
            <p className="text-[13px] text-muted-foreground">
              {lines.length} {lines.length === 1 ? 'line' : 'lines'} · est. from
              last purchase prices
            </p>
            <p className="flex items-baseline gap-3">
              <span className="text-[13px] font-semibold">Draft total</span>
              <span className="text-[28px] leading-[1.1] font-bold">
                {formatRupiah(totalFor(current))}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              variant="outline"
              size="sm"
              className="h-11"
              onClick={() =>
                setToast({
                  title: 'Draft shared',
                  description: `${current}’s draft was copied so you can send it.`,
                })
              }
            >
              Share with Supplier
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-11"
              disabled={!canReceive}
              onClick={receive}
            >
              Add EXP Dates to Receive
            </Button>
          </div>
        </SurfaceCard>

        <SurfaceCard className="gap-1 p-6">
          <h2 className="pb-2 text-[18px] leading-[1.3] font-semibold">
            All drafts
          </h2>
          {supplierNames.map((supplier) => (
            <button
              key={supplier}
              type="button"
              onClick={() => setActive(supplier)}
              className={cn(
                'flex items-center gap-3 border-b border-border py-3 text-left outline-none last:border-b-0',
                supplier === current &&
                  'rounded-[var(--radius-lg)] border-b-0 bg-background px-3',
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[13px] font-semibold">{supplier}</span>
                <span className="text-[12px] text-muted-foreground">
                  {linesFor(supplier)
                    .map((item) => {
                      const ingredient = byId.get(item.ingredientId)
                      return supplierNames.length > 0 && ingredient
                        ? `${ingredient.name} ${formatQty(amountOf(item), ingredient.unit)}`
                        : ''
                    })
                    .join(', ')}
                </span>
              </span>
              <span className="text-[13px] font-semibold whitespace-nowrap">
                {formatRupiah(totalFor(supplier))}
              </span>
            </button>
          ))}
          <div className="flex items-baseline justify-between pt-3.5">
            <span className="text-[13px] font-semibold">Total</span>
            <span className="text-[22px] font-bold">
              {formatRupiah(grandTotal)}
            </span>
          </div>
          <p className="text-[12px] text-muted-foreground">
            {overEstimate >= 0
              ? `${formatRupiah(overEstimate)} above the estimate because of rounding up to pack sizes.`
              : `${formatRupiah(-overEstimate)} below the estimate.`}
          </p>
        </SurfaceCard>
      </div>

      <FloatingToast
        open={toast !== null}
        title={toast?.title ?? ''}
        description={toast?.description}
        onDismiss={() => setToast(null)}
      />
    </div>
  )
}
