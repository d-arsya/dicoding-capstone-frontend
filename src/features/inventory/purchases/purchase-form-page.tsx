import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { MoneyInput } from '#/components/ui/money-input'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import alertIcon from '../assets/alert-circle-14.svg'
import arrowIcon from '../assets/arrow-right-14.svg'
import cameraIcon from '../assets/camera-18.svg'
import chevronIcon from '../assets/chevron-down-select-16.svg'
import infoIcon from '../assets/info-18.svg'
import plusIcon from '../assets/plus-16.svg'
import trashIcon from '../assets/trash-16.svg'
import { StatusChip } from '../components/status-chips'
import { suppliers } from '../inventory-fixtures'
import {
  TODAY,
  formatNumber,
  perUnit,
  roundQty,
  statusOf,
  stockOf,
} from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import type { PurchaseDraft } from '../inventory-store'
import { hasErrors, parseQuantity, validateLine } from './purchase-lines'
import type { LineState } from './purchase-lines'

let lineCounter = 0
function newLine(partial: Partial<LineState> = {}): LineState {
  lineCounter += 1
  return {
    id: `line-${lineCounter}`,
    ingredientId: '',
    quantity: '',
    total: 0,
    expDate: '',
    ...partial,
  }
}

/** The demo receipt from the Figma frames. */
function demoLines(): LineState[] {
  return [
    newLine({
      ingredientId: 'chicken-thigh',
      quantity: '10',
      total: 650_000,
      expDate: '2026-11-12',
    }),
    newLine({
      ingredientId: 'eggs',
      quantity: '60',
      total: 120_000,
      expDate: '2026-11-30',
    }),
    newLine({
      ingredientId: 'fresh-milk',
      quantity: '12',
      total: 264_000,
      expDate: '2026-11-16',
    }),
    newLine({
      ingredientId: 'jasmine-rice',
      quantity: '25',
      total: 375_000,
      expDate: '2027-05-09',
    }),
  ]
}

function fromDraft(draft: PurchaseDraft): LineState[] {
  return draft.lines.map((line) =>
    newLine({
      ingredientId: line.ingredientId,
      quantity: line.quantity > 0 ? String(line.quantity) : '',
      total: line.total,
      expDate: line.expDate,
    }),
  )
}

const pillField =
  'h-10 w-full rounded-full border bg-card px-[15px] text-[13px] outline-none focus:border-primary'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-[11px] font-medium text-muted-foreground xl:hidden">
        {label}
      </span>
      {children}
    </div>
  )
}

export function PurchaseFormPage() {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const prefill = useInventoryStore((state) => state.purchasePrefill)
  const addPurchase = useInventoryStore((state) => state.addPurchase)
  const setPurchasePrefill = useInventoryStore(
    (state) => state.setPurchasePrefill,
  )
  const navigate = useNavigate()

  const [supplier, setSupplier] = useState<string>(
    prefill?.supplier ?? suppliers[0],
  )
  const [date, setDate] = useState(prefill?.date ?? TODAY)
  const [receipt, setReceipt] = useState(prefill ? '' : 'INV-55821')
  const [lines, setLines] = useState<LineState[]>(() =>
    prefill ? fromDraft(prefill) : demoLines(),
  )
  const [attempted, setAttempted] = useState(false)
  const [photoName, setPhotoName] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const checked = lines.map((line) => ({
    line,
    errors: validateLine(line, byId.get(line.ingredientId)),
  }))
  const invalidCount = checked.filter((item) => hasErrors(item.errors)).length
  const total = lines.reduce((sum, line) => sum + line.total, 0)
  const blocked = attempted && invalidCount > 0

  function patch(id: string, change: Partial<LineState>) {
    setLines((current) =>
      current.map((line) => (line.id === id ? { ...line, ...change } : line)),
    )
  }

  function save() {
    if (invalidCount > 0 || lines.length === 0) {
      setAttempted(true)
      return
    }
    const created = addPurchase({
      supplier,
      date,
      receipt,
      lines: checked.map(({ line }) => ({
        ingredientId: line.ingredientId,
        quantity: parseQuantity(line.quantity) ?? 0,
        total: line.total,
        expDate: line.expDate,
      })),
    })
    void navigate({
      to: '/inventory/purchases/$purchaseId',
      params: { purchaseId: created.id },
      search: { saved: true },
    })
  }

  function cancel() {
    setPurchasePrefill(null)
    void navigate({ to: '/inventory/purchases' })
  }

  // Stock preview, one row per ingredient on the receipt.
  const preview = Array.from(
    new Set(lines.map((line) => line.ingredientId).filter(Boolean)),
  ).flatMap((ingredientId) => {
    const entry = byId.get(ingredientId)
    if (!entry) return []
    const before = stockOf(entry, batches)
    const related = checked.filter(
      (item) => item.line.ingredientId === ingredientId,
    )
    const bad = related.find(
      (item) => item.errors.quantity ?? item.errors.expDate,
    )
    const added = related.reduce(
      (sum, item) => sum + (parseQuantity(item.line.quantity) ?? 0),
      0,
    )
    return [{ entry, before, after: roundQty(before + added), bad, attempted }]
  })
  const showExpiredNote = checked.some((item) => item.errors.expDate)

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Purchases', to: '/inventory/purchases' },
          { label: 'New purchase' },
        ]}
        title="New purchase"
        actions={
          <>
            <Button variant="outline" onClick={cancel}>
              Cancel
            </Button>
            <Button disabled={blocked} onClick={save}>
              {blocked
                ? `Fix ${invalidCount} ${invalidCount === 1 ? 'Line' : 'Lines'} to Save`
                : `Save Purchase · ${formatRupiah(total)}`}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-stretch">
        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-4 px-5 py-6 md:px-7">
            <h2 className="text-[18px] leading-[1.3] font-semibold">Receipt</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <label className="flex flex-col gap-2 text-[13px] font-semibold">
                Supplier
                <span className="relative">
                  <select
                    value={supplier}
                    onChange={(event) => setSupplier(event.target.value)}
                    className="h-11 w-full appearance-none rounded-full border border-[var(--border-strong)] bg-card pr-10 pl-[19px] text-[13px] font-normal outline-none focus:border-primary"
                  >
                    {suppliers.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                  <img
                    src={chevronIcon}
                    alt=""
                    width={16}
                    height={16}
                    className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
                  />
                </span>
              </label>
              <label className="flex flex-col gap-2 text-[13px] font-semibold">
                Purchase date
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="h-11 w-full rounded-full border border-[var(--border-strong)] bg-card px-[19px] text-[13px] font-normal outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-2 text-[13px] font-semibold">
                <span>
                  Receipt no.{' '}
                  <span className="font-normal text-muted-foreground">
                    · optional
                  </span>
                </span>
                <input
                  value={receipt}
                  onChange={(event) => setReceipt(event.target.value)}
                  autoComplete="off"
                  className="h-11 w-full rounded-full border border-[var(--border-strong)] bg-card px-[19px] text-[13px] font-normal outline-none focus:border-primary"
                />
              </label>
              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-dashed border-[var(--border-strong)] bg-background px-3 text-[13px] font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
                >
                  <img src={cameraIcon} alt="" width={18} height={18} />
                  <span className="truncate">
                    {photoName ?? 'Add Receipt Photo'}
                  </span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  tabIndex={-1}
                  className="sr-only"
                  onChange={(event) =>
                    setPhotoName(event.target.files?.[0]?.name ?? null)
                  }
                />
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard className="gap-2.5 px-5 py-6 md:px-7 lg:flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                Ingredients
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Each line becomes a stock batch with its own EXP date
              </p>
            </div>

            {blocked ? (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-[var(--radius-md)] bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger-foreground"
              >
                <img src={alertIcon} alt="" width={14} height={14} />
                {invalidCount}{' '}
                {invalidCount === 1 ? 'line needs' : 'lines need'} fixing before
                you can save.
              </p>
            ) : null}

            <div
              aria-hidden="true"
              className="hidden grid-cols-[1.2fr_0.8fr_0.7fr_1.1fr_1fr_1.1fr_36px] gap-2.5 border-b border-border pt-1.5 pb-2 text-[11px] font-medium text-muted-foreground xl:grid"
            >
              <span>Ingredient</span>
              <span>Qty</span>
              <span>Unit</span>
              <span>Price paid (line total)</span>
              <span>Cost per unit</span>
              <span>EXP date</span>
              <span />
            </div>

            <div className="flex flex-col gap-3">
              {checked.map(({ line, errors }, index) => {
                const entry = byId.get(line.ingredientId)
                const quantity = parseQuantity(line.quantity)
                const unitCost = quantity ? perUnit(line.total, quantity) : null
                const shown = attempted ? errors : {}
                const message =
                  shown.expDate ??
                  shown.quantity ??
                  shown.ingredient ??
                  shown.total
                return (
                  <div key={line.id} className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-2 gap-2.5 rounded-[var(--radius-xl)] border border-border p-3 sm:grid-cols-3 xl:grid-cols-[1.2fr_0.8fr_0.7fr_1.1fr_1fr_1.1fr_36px] xl:items-center xl:rounded-none xl:border-0 xl:p-0">
                      <Field label="Ingredient">
                        <span className="relative">
                          <select
                            aria-label={`Ingredient, line ${index + 1}`}
                            value={line.ingredientId}
                            onChange={(event) =>
                              patch(line.id, {
                                ingredientId: event.target.value,
                              })
                            }
                            className={cn(
                              pillField,
                              'appearance-none pr-8 font-semibold',
                              shown.ingredient
                                ? 'border-[1.5px] border-destructive'
                                : 'border-[var(--border-strong)]',
                            )}
                          >
                            <option value="">Choose…</option>
                            {ingredients.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.name}
                              </option>
                            ))}
                          </select>
                          <img
                            src={chevronIcon}
                            alt=""
                            width={14}
                            height={14}
                            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
                          />
                        </span>
                      </Field>
                      <Field label="Qty">
                        <input
                          aria-label={`Quantity, line ${index + 1}`}
                          inputMode="decimal"
                          placeholder="0"
                          value={line.quantity}
                          aria-invalid={shown.quantity ? true : undefined}
                          onChange={(event) =>
                            patch(line.id, {
                              quantity: event.target.value.replace(
                                /[^\d.,]/g,
                                '',
                              ),
                            })
                          }
                          className={cn(
                            pillField,
                            shown.quantity
                              ? 'border-[1.5px] border-destructive'
                              : 'border-[var(--border-strong)]',
                          )}
                        />
                      </Field>
                      <Field label="Unit">
                        <span className="flex h-10 items-center rounded-full bg-muted px-3.5 text-[13px]">
                          {entry?.unit ?? '—'}
                        </span>
                      </Field>
                      <Field label="Price paid (line total)">
                        <MoneyInput
                          size="sm"
                          aria-label={`Price paid, line ${index + 1}`}
                          value={line.total}
                          invalid={Boolean(shown.total)}
                          onChange={(value) => patch(line.id, { total: value })}
                        />
                      </Field>
                      <Field label="Cost per unit">
                        <span className="flex h-10 items-center text-[12px] text-muted-foreground">
                          {unitCost && entry
                            ? `${formatRupiah(unitCost)} / ${entry.unit}`
                            : '—'}
                        </span>
                      </Field>
                      <Field label="EXP date">
                        <input
                          type="date"
                          aria-label={`EXP date, line ${index + 1}`}
                          value={line.expDate}
                          min={TODAY}
                          aria-invalid={shown.expDate ? true : undefined}
                          onChange={(event) =>
                            patch(line.id, { expDate: event.target.value })
                          }
                          className={cn(
                            pillField,
                            shown.expDate
                              ? 'border-[1.5px] border-destructive'
                              : 'border-[var(--border-strong)]',
                          )}
                        />
                      </Field>
                      <div className="flex items-end justify-end sm:col-span-1 xl:items-center xl:justify-center">
                        <button
                          type="button"
                          aria-label={`Remove line ${index + 1}`}
                          onClick={() =>
                            setLines((current) =>
                              current.filter((item) => item.id !== line.id),
                            )
                          }
                          className="flex size-9 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
                        >
                          <img src={trashIcon} alt="" width={16} height={16} />
                        </button>
                      </div>
                    </div>
                    {message ? (
                      <p className="flex items-center gap-1.5 pl-1 text-[12px] text-danger-foreground">
                        <img src={alertIcon} alt="" width={14} height={14} />
                        {message}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setLines((current) => [...current, newLine()])}
              className="mt-1 flex h-10 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-[var(--border-strong)] bg-card px-[19px] text-[13px] font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
            >
              <img src={plusIcon} alt="" width={16} height={16} />
              Add Ingredient
            </button>

            <div className="mt-auto flex flex-wrap items-baseline justify-between gap-3 border-t border-dashed border-[var(--border-strong)] pt-[15px]">
              <p className="text-[13px] text-muted-foreground">
                {lines.length} {lines.length === 1 ? 'line' : 'lines'}
                {blocked
                  ? ` · ${invalidCount} need fixing`
                  : ' · units come from each ingredient’s setup'}
              </p>
              <p className="flex items-baseline gap-3">
                <span className="text-[13px] font-semibold">Total</span>
                <span className="text-[28px] leading-[1.1] font-bold">
                  {formatRupiah(total)}
                </span>
              </p>
            </div>
          </SurfaceCard>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-3 p-6">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                Stock after saving
              </h2>
              <p className="text-[12px] text-muted-foreground">
                {blocked
                  ? 'Fix the marked lines to complete the preview'
                  : 'Preview of the Warehouse once this is saved'}
              </p>
            </div>
            <div className="flex flex-col">
              {preview.length === 0 ? (
                <p className="py-3 text-[13px] text-muted-foreground">
                  Add an ingredient to see its stock.
                </p>
              ) : (
                preview.map(({ entry, before, after, bad }) => {
                  const beforeStatus = statusOf(before, entry.safeLevel)
                  const afterStatus = statusOf(after, entry.safeLevel)
                  const showBad = attempted && bad
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center gap-2.5 border-b border-border py-2.5 last:border-b-0"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="text-[13px] font-semibold">
                          {entry.name}
                        </p>
                        <p
                          className={cn(
                            'text-[12px]',
                            showBad
                              ? 'text-danger-foreground'
                              : 'text-muted-foreground',
                          )}
                        >
                          {showBad
                            ? bad.errors.expDate
                              ? 'Check the EXP date'
                              : 'Enter a quantity'
                            : `${formatNumber(before)} → ${formatNumber(after)} ${entry.unit}`}
                        </p>
                      </div>
                      {showBad ? (
                        <StatusChip status={beforeStatus} size="sm" />
                      ) : beforeStatus === afterStatus ? (
                        <StatusChip status={afterStatus} size="sm" />
                      ) : (
                        <>
                          <StatusChip status={beforeStatus} size="sm" />
                          <img src={arrowIcon} alt="" width={14} height={14} />
                          <StatusChip status={afterStatus} size="sm" />
                        </>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </SurfaceCard>
          <div className="flex items-start gap-2.5 rounded-[var(--radius-xl)] bg-info-soft px-4 py-3.5">
            <img
              src={infoIcon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <p className="text-[12px] leading-[1.45] text-info-foreground">
              {showExpiredNote && attempted
                ? 'Expired stock can’t be added. If you received expired goods, return them to the supplier instead of logging them.'
                : 'Batches that expire soonest are used first (FEFO). The cost per unit feeds HPP on the owner dashboard.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
