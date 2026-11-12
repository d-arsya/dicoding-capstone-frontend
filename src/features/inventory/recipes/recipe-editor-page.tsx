import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { PillTabs } from '#/components/ui/tabs'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import chevronIcon from '../assets/chevron-down-14.svg'
import infoIcon from '../assets/info-gray-18.svg'
import plusSmallIcon from '../assets/plus-14.svg'
import plusIcon from '../assets/plus-18.svg'
import trashIcon from '../assets/trash-16.svg'
import { formatNumber } from '../inventory-model'
import type { Ingredient, Unit } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import {
  defaultRecipeUnit,
  recipeUnits,
  toStockUnit,
  viewLine,
} from './recipe-math'
import { recipeUsedFor, storeAverageFoodCost } from './recipes-fixtures'
import type {
  RecipeLine,
  RecipeVariant,
  VariantChange,
} from './recipes-fixtures'
import { useRecipesStore } from './recipes-store'

type Section = 'base' | 'variants'

const rowColumns = 'xl:grid-cols-[1.3fr_1fr_1fr_1.3fr_0.9fr_0.5fr]'

let nextId = 0
function freshId(prefix: string) {
  nextId += 1
  return `${prefix}-new-${nextId}`
}

function UnitSelect({
  value,
  onChange,
  label,
  invalid,
}: {
  value: Unit
  onChange: (unit: Unit) => void
  label: string
  invalid?: boolean
}) {
  return (
    <span className="relative block">
      <select
        aria-label={label}
        aria-invalid={invalid}
        value={value}
        onChange={(event) => onChange(event.target.value as Unit)}
        className="h-10 w-full appearance-none rounded-full border border-[var(--border-strong)] bg-card pr-9 pl-[13px] text-[13px] outline-none focus:border-primary aria-invalid:border-destructive"
      >
        {recipeUnits.map((unit) => (
          <option key={unit} value={unit}>
            {unit}
          </option>
        ))}
      </select>
      <img
        src={chevronIcon}
        alt=""
        width={14}
        height={14}
        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
      />
    </span>
  )
}

function AmountInput({
  value,
  onChange,
  label,
  invalid,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  invalid?: boolean
}) {
  return (
    <input
      aria-label={label}
      aria-invalid={invalid}
      inputMode="decimal"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-full border border-[var(--border-strong)] bg-card px-[15px] text-[13px] outline-none focus:border-primary aria-invalid:border-destructive"
    />
  )
}

function RemoveButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 shrink-0 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
    >
      <img src={trashIcon} alt="" width={16} height={16} />
    </button>
  )
}

function AddIngredientSelect({
  ingredients,
  onAdd,
}: {
  ingredients: readonly Ingredient[]
  onAdd: (ingredient: Ingredient) => void
}) {
  return (
    <span className="relative mt-1 block">
      <img
        src={plusIcon}
        alt=""
        width={18}
        height={18}
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
      />
      <select
        aria-label="Add an ingredient from the Warehouse"
        value=""
        onChange={(event) => {
          const picked = ingredients.find(
            (entry) => entry.id === event.target.value,
          )
          if (picked) onAdd(picked)
        }}
        className="h-10 w-full cursor-pointer appearance-none rounded-full border-[1.5px] border-dashed border-[var(--border-strong)] bg-card pr-9 pl-[45px] text-[13px] text-[var(--text-disabled)] outline-none focus:border-primary"
      >
        <option value="">Add an ingredient from the Warehouse</option>
        {ingredients.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.name} · stocked in {entry.unit}
          </option>
        ))}
      </select>
    </span>
  )
}

function LineRow({
  line,
  ingredient,
  attempted,
  onChange,
  onRemove,
}: {
  line: RecipeLine
  ingredient: Ingredient | undefined
  attempted: boolean
  onChange: (next: RecipeLine) => void
  onRemove: () => void
}) {
  const view = viewLine(line, ingredient)
  const name = ingredient?.name ?? 'Unknown ingredient'
  const unitError = view.error === 'unit' ? ingredient : undefined
  const amountError = view.error === 'amount' && attempted

  return (
    <div className="border-b border-border py-2.5 last:border-b-0">
      <div
        className={cn(
          'flex flex-col gap-2.5 xl:grid xl:items-start xl:gap-x-2.5',
          rowColumns,
        )}
      >
        <div className="flex items-center justify-between gap-2 xl:h-10">
          <p className="text-[13px] font-semibold">{name}</p>
          <span className="xl:hidden">
            <RemoveButton label={`Remove ${name}`} onClick={onRemove} />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 xl:contents">
          <AmountInput
            label={`Amount of ${name}`}
            value={line.amount}
            invalid={amountError}
            onChange={(amount) => onChange({ ...line, amount })}
          />
          <UnitSelect
            label={`Unit for ${name}`}
            value={line.unit}
            invalid={Boolean(unitError)}
            onChange={(unit) => onChange({ ...line, unit })}
          />
        </div>
        <p className="text-[12px] text-muted-foreground xl:flex xl:h-10 xl:items-center">
          <span className="xl:hidden">Deducted from stock: </span>
          {view.deductedLabel}
        </p>
        <p className="text-right text-[13px] xl:flex xl:h-10 xl:items-center xl:justify-end">
          {view.error ? '—' : formatRupiah(view.cost)}
        </p>
        <span className="hidden justify-center xl:flex">
          <RemoveButton label={`Remove ${name}`} onClick={onRemove} />
        </span>
      </div>
      {unitError ? (
        <div
          role="alert"
          className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-lg)] bg-danger-soft px-3.5 py-2.5 text-[12px] text-danger-foreground"
        >
          <p className="min-w-0 flex-1">
            {unitError.name} is stocked in {unitError.unit}, so it can’t be
            measured in {line.unit}.
          </p>
          <button
            type="button"
            onClick={() =>
              onChange({ ...line, unit: defaultRecipeUnit(unitError.unit) })
            }
            className="font-semibold underline outline-none"
          >
            Switch to {defaultRecipeUnit(unitError.unit)}
          </button>
        </div>
      ) : null}
      {amountError ? (
        <p role="alert" className="mt-1.5 text-[12px] text-danger-foreground">
          Enter how much {name.toLowerCase()} goes in one portion.
        </p>
      ) : null}
    </div>
  )
}

function ChangeRow({
  change,
  ingredient,
  baseAmount,
  baseTotal,
  onChange,
  onRemove,
}: {
  change: VariantChange
  ingredient: Ingredient | undefined
  /** The base recipe's amount for this ingredient, for skip rows. */
  baseAmount: string | null
  /** Base deduction in stock units, for the "in total" label. */
  baseTotal: number
  onChange: (next: VariantChange) => void
  onRemove: () => void
}) {
  const name = ingredient?.name ?? 'Unknown ingredient'
  const skip = change.mode === 'skip'
  const view = viewLine(change, ingredient)
  let result = view.deductedLabel
  if (skip) result = 'Not deducted'
  else if (view.deducted !== null && ingredient?.unit === 'pcs') {
    result = `${formatNumber(baseTotal + view.deducted)} ${name.toLowerCase()} in total`
  }

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 sm:grid-cols-[64px_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_36px]">
      <span
        className={cn(
          'flex h-7 w-16 items-center justify-center rounded-full text-[12px] font-bold',
          skip
            ? 'bg-danger-soft text-danger-foreground'
            : 'bg-success-soft text-success-foreground',
        )}
      >
        {skip ? 'Skip' : 'Add'}
      </span>
      <p className="text-[13px] font-semibold">{name}</p>
      <span className="sm:hidden">
        <RemoveButton label={`Remove ${name} change`} onClick={onRemove} />
      </span>
      {skip ? (
        <>
          <span className="flex h-10 items-center rounded-full bg-muted px-3.5 text-[13px] text-muted-foreground line-through sm:col-auto">
            {baseAmount ?? change.amount}
          </span>
          <span className="flex h-10 items-center rounded-full bg-muted px-3 text-[13px] text-muted-foreground">
            {change.unit}
          </span>
        </>
      ) : (
        <>
          <AmountInput
            label={`${name} amount`}
            value={change.amount}
            onChange={(amount) => onChange({ ...change, amount })}
          />
          <UnitSelect
            label={`${name} unit`}
            value={change.unit}
            invalid={view.error === 'unit'}
            onChange={(unit) => onChange({ ...change, unit })}
          />
        </>
      )}
      <p className="col-span-3 text-[12px] text-muted-foreground sm:col-span-1">
        {result}
      </p>
      <span className="hidden sm:block">
        <RemoveButton label={`Remove ${name} change`} onClick={onRemove} />
      </span>
    </div>
  )
}

function costDelta(
  variant: RecipeVariant,
  base: readonly RecipeLine[],
  byId: ReadonlyMap<string, Ingredient>,
): number {
  return variant.changes.reduce((sum, change) => {
    if (change.mode === 'add') {
      return sum + viewLine(change, byId.get(change.ingredientId)).cost
    }
    const baseLine = base.find(
      (line) => line.ingredientId === change.ingredientId,
    )
    return baseLine
      ? sum - viewLine(baseLine, byId.get(baseLine.ingredientId)).cost
      : sum
  }, 0)
}

function signed(amount: number) {
  return `${amount < 0 ? '−' : '+'}${formatRupiah(Math.abs(amount))}`
}

function Editor({ recipeId }: { recipeId: string }) {
  const item = useRecipesStore((state) =>
    state.menu.find((entry) => entry.id === recipeId),
  )
  const saveRecipe = useRecipesStore((state) => state.saveRecipe)
  const ingredients = useInventoryStore((state) => state.ingredients)
  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))

  const [lines, setLines] = useState<RecipeLine[]>(item?.lines ?? [])
  const [variants, setVariants] = useState<RecipeVariant[]>(
    item?.variants ?? [],
  )
  const [section, setSection] = useState<Section>('base')
  const [attempted, setAttempted] = useState(false)
  const [toastOpen, setToastOpen] = useState(false)
  const [inUse, setInUse] = useState(false)
  const [exampleId, setExampleId] = useState<string | null>(
    item?.variants[0]?.id ?? null,
  )

  if (!item) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
        <PageHeader
          crumbs={[
            { label: 'Inventory' },
            { label: 'Recipes', to: '/inventory/recipes' },
          ]}
          title="Menu item not found"
        />
        <p className="text-[13px] text-muted-foreground">
          <Link to="/inventory/recipes" className="font-semibold underline">
            Back to recipes
          </Link>
        </p>
      </div>
    )
  }

  const savedLines = item.lines ?? []
  const dirty =
    JSON.stringify([lines, variants]) !==
    JSON.stringify([savedLines, item.variants])

  const lineViews = lines.map((line) =>
    viewLine(line, byId.get(line.ingredientId)),
  )
  const cost = lineViews.reduce((sum, view) => sum + view.cost, 0)
  const foodCost = lines.length > 0 ? Math.round((cost / item.price) * 100) : 0
  const problems = lineViews.filter((view) => view.error !== null).length
  const usedIds = new Set(lines.map((line) => line.ingredientId))
  const allergens = [
    ...new Set(
      lines.flatMap((line) => byId.get(line.ingredientId)?.allergens ?? []),
    ),
  ]

  const edit = (apply: () => void) => {
    apply()
    setInUse(false)
  }
  const updateVariant = (
    id: string,
    next: (variant: RecipeVariant) => RecipeVariant,
  ) =>
    edit(() =>
      setVariants((current) =>
        current.map((entry) => (entry.id === id ? next(entry) : entry)),
      ),
    )

  const save = () => {
    if (lines.length === 0 || problems > 0) {
      setAttempted(true)
      setSection('base')
      return
    }
    saveRecipe(item.id, lines, variants)
    setAttempted(false)
    setInUse(true)
    setToastOpen(true)
  }
  const discard = () => {
    setLines(item.lines ?? [])
    setVariants(item.variants)
    setAttempted(false)
  }

  const example = variants.find((entry) => entry.id === exampleId) ?? null
  const baseTotals = new Map<string, number>()
  lines.forEach((line, index) => {
    const deducted = lineViews[index]?.deducted
    if (deducted != null) {
      baseTotals.set(
        line.ingredientId,
        (baseTotals.get(line.ingredientId) ?? 0) + deducted,
      )
    }
  })
  const exampleTotals = new Map(baseTotals)
  const added = new Map<string, number>()
  if (example) {
    for (const change of example.changes) {
      const ingredient = byId.get(change.ingredientId)
      if (change.mode === 'skip') exampleTotals.delete(change.ingredientId)
      else if (ingredient) {
        const amount = Number(change.amount.replace(',', '.'))
        const converted = toStockUnit(amount, change.unit, ingredient.unit)
        if (converted !== null) {
          added.set(change.ingredientId, converted)
          exampleTotals.set(
            change.ingredientId,
            (exampleTotals.get(change.ingredientId) ?? 0) + converted,
          )
        }
      }
    }
  }
  const exampleCost = cost + (example ? costDelta(example, lines, byId) : 0)
  const guestPays = item.price + (example?.guestPrice ?? 0)

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={[
          { label: 'Inventory' },
          { label: 'Recipes', to: '/inventory/recipes' },
          { label: item.name },
        ]}
        title={item.name}
        titleAdornment={
          <span className="text-[13px] font-normal text-muted-foreground">
            {item.category} · {formatRupiah(item.price)}
          </span>
        }
        center={
          <PillTabs
            aria-label="Recipe sections"
            value={section}
            onValueChange={(value) => setSection(value as Section)}
            items={[
              { label: 'Base recipe', value: 'base' },
              {
                label: `Option variants · ${variants.length}`,
                value: 'variants',
              },
            ]}
          />
        }
        actions={
          <>
            {dirty ? (
              <span className="flex items-center gap-2 text-[12px] font-medium text-warning-foreground">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-warning"
                />
                Unsaved changes
              </span>
            ) : inUse ? (
              <span className="flex items-center gap-2 text-[12px] font-medium text-success-foreground">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-success"
                />
                Now in use
              </span>
            ) : null}
            <Button variant="outline" disabled={!dirty} onClick={discard}>
              Discard
            </Button>
            <Button disabled={!dirty} onClick={save}>
              Save Recipe
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_380px]">
        {section === 'base' ? (
          <SurfaceCard className="gap-2.5 px-5 py-6 md:px-7">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="text-[22px] leading-tight font-bold">
                Ingredients per portion
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Enter g or ml, we convert to the stock unit
              </p>
            </div>
            <div
              className={cn(
                'hidden gap-x-2.5 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
                rowColumns,
              )}
            >
              <p>Ingredient</p>
              <p>Amount</p>
              <p>Unit</p>
              <p>Deducted from stock</p>
              <p className="text-right">Cost</p>
              <p />
            </div>
            {lines.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-muted-foreground">
                No ingredients yet. Add the first one below.
              </p>
            ) : (
              lines.map((line) => (
                <LineRow
                  key={line.id}
                  line={line}
                  ingredient={byId.get(line.ingredientId)}
                  attempted={attempted}
                  onChange={(next) =>
                    edit(() =>
                      setLines((current) =>
                        current.map((entry) =>
                          entry.id === next.id ? next : entry,
                        ),
                      ),
                    )
                  }
                  onRemove={() =>
                    edit(() => {
                      setLines((current) =>
                        current.filter((entry) => entry.id !== line.id),
                      )
                    })
                  }
                />
              ))
            )}
            <AddIngredientSelect
              ingredients={ingredients.filter(
                (entry) => !usedIds.has(entry.id),
              )}
              onAdd={(ingredient) =>
                edit(() =>
                  setLines((current) => [
                    ...current,
                    {
                      id: freshId('l'),
                      ingredientId: ingredient.id,
                      amount: '',
                      unit: defaultRecipeUnit(ingredient.unit),
                    },
                  ]),
                )
              }
            />
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3 border-t border-dashed border-[var(--border-strong)] pt-[15px]">
              <p className="text-[13px] text-muted-foreground">
                {lines.length}{' '}
                {lines.length === 1 ? 'ingredient' : 'ingredients'}
              </p>
              <p className="flex items-baseline gap-3">
                <span className="text-[13px] font-semibold">
                  Cost per portion
                </span>
                <span className="text-[28px] leading-[1.1] font-bold">
                  {formatRupiah(cost)}
                </span>
              </p>
            </div>
          </SurfaceCard>
        ) : (
          <SurfaceCard className="gap-3.5 px-5 py-6 md:px-7">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[22px] leading-tight font-bold">
                Option variants
              </h2>
              <p className="text-[13px] text-muted-foreground">
                Only for options marked “Affects recipe” in the product. Each
                one changes the base recipe.
              </p>
            </div>
            {variants.length === 0 ? (
              <p className="py-4 text-[13px] text-muted-foreground">
                This menu item has no options that change its recipe.
              </p>
            ) : null}
            {variants.map((entry) => {
              const delta = costDelta(entry, lines, byId)
              const selected = entry.id === exampleId
              return (
                <article
                  key={entry.id}
                  className={cn(
                    'flex flex-col gap-2.5 rounded-[var(--radius-xl)] border px-5 py-[17px]',
                    selected
                      ? 'border-[1.5px] border-primary px-[19.5px] py-[16.5px]'
                      : 'border-border',
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setExampleId(entry.id)}
                    className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-left outline-none"
                  >
                    <span className="text-[15px] font-semibold">
                      {entry.name}{' '}
                      <span className="font-normal text-muted-foreground">
                        · {entry.group} ·{' '}
                        {entry.guestPrice > 0
                          ? `+${formatRupiah(entry.guestPrice)} to guest`
                          : 'free'}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'text-[12px] font-semibold',
                        delta > 0
                          ? 'text-success-foreground'
                          : 'text-muted-foreground',
                      )}
                    >
                      {signed(delta)} cost
                    </span>
                  </button>
                  {entry.changes.map((change) => {
                    const baseLine = lines.find(
                      (line) => line.ingredientId === change.ingredientId,
                    )
                    return (
                      <ChangeRow
                        key={change.id}
                        change={change}
                        ingredient={byId.get(change.ingredientId)}
                        baseAmount={baseLine?.amount ?? null}
                        baseTotal={baseTotals.get(change.ingredientId) ?? 0}
                        onChange={(next) =>
                          updateVariant(entry.id, (current) => ({
                            ...current,
                            changes: current.changes.map((candidate) =>
                              candidate.id === next.id ? next : candidate,
                            ),
                          }))
                        }
                        onRemove={() =>
                          updateVariant(entry.id, (current) => ({
                            ...current,
                            changes: current.changes.filter(
                              (candidate) => candidate.id !== change.id,
                            ),
                          }))
                        }
                      />
                    )
                  })}
                  <span className="relative block w-fit max-w-full">
                    <img
                      src={plusSmallIcon}
                      alt=""
                      width={14}
                      height={14}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                    />
                    <select
                      aria-label={`Add or skip another ingredient for ${entry.name}`}
                      value=""
                      onChange={(event) => {
                        const [mode, ingredientId] =
                          event.target.value.split(':')
                        const ingredient = byId.get(ingredientId)
                        if (
                          !ingredient ||
                          (mode !== 'add' && mode !== 'skip')
                        ) {
                          return
                        }
                        const baseLine = lines.find(
                          (line) => line.ingredientId === ingredientId,
                        )
                        updateVariant(entry.id, (current) => ({
                          ...current,
                          changes: [
                            ...current.changes,
                            {
                              id: freshId('c'),
                              mode,
                              ingredientId,
                              amount:
                                mode === 'skip' ? (baseLine?.amount ?? '') : '',
                              unit:
                                mode === 'skip'
                                  ? (baseLine?.unit ?? 'g')
                                  : defaultRecipeUnit(ingredient.unit),
                            },
                          ],
                        }))
                      }}
                      className="h-8 max-w-full cursor-pointer appearance-none rounded-full border-[1.5px] border-dashed border-[var(--border-strong)] bg-card pr-4 pl-[33px] text-[12px] font-semibold outline-none focus:border-primary"
                    >
                      <option value="">Add or Skip Another Ingredient</option>
                      <optgroup label="Add">
                        {ingredients
                          .filter(
                            (candidate) =>
                              !entry.changes.some(
                                (change) =>
                                  change.ingredientId === candidate.id,
                              ),
                          )
                          .map((candidate) => (
                            <option
                              key={candidate.id}
                              value={`add:${candidate.id}`}
                            >
                              Add {candidate.name}
                            </option>
                          ))}
                      </optgroup>
                      <optgroup label="Skip">
                        {lines
                          .filter(
                            (line) =>
                              !entry.changes.some(
                                (change) =>
                                  change.ingredientId === line.ingredientId,
                              ),
                          )
                          .map((line) => (
                            <option
                              key={line.id}
                              value={`skip:${line.ingredientId}`}
                            >
                              Skip {byId.get(line.ingredientId)?.name}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </span>
                </article>
              )
            })}
            <div className="flex items-start gap-2.5 rounded-[var(--radius-lg)] bg-background px-4 py-3">
              <img
                src={infoIcon}
                alt=""
                width={18}
                height={18}
                className="mt-px shrink-0"
              />
              <p className="text-[12px] leading-[1.45]">
                Spice level (Mild to Extra hot) doesn’t change the ingredients,
                so it uses the base recipe.
              </p>
            </div>
          </SurfaceCard>
        )}

        {section === 'base' ? (
          <div className="flex min-w-0 flex-col gap-5">
            <SurfaceCard className="gap-3 p-6">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                Cost &amp; margin
              </h2>
              <div className="flex justify-between text-[13px]">
                <span className="text-muted-foreground">Menu price</span>
                <span>{formatRupiah(item.price)}</span>
              </div>
              <div className="flex justify-between text-[13px]">
                <span className="text-muted-foreground">
                  Cost per portion (HPP)
                </span>
                <span>{formatRupiah(cost)}</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-strong)] pt-[11px]">
                <span className="text-[13px] font-semibold">Gross margin</span>
                <span className="text-[22px] font-bold">
                  {formatRupiah(item.price - cost)}
                </span>
              </div>
              <div
                role="img"
                aria-label={`Food cost ${foodCost} percent of price`}
                className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--primary-soft)]"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, foodCost)}%` }}
                />
              </div>
              <p className="text-[12px] text-muted-foreground">
                Food cost {foodCost}% · store average {storeAverageFoodCost}%
              </p>
            </SurfaceCard>

            <SurfaceCard className="gap-3 p-6">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-[18px] leading-[1.3] font-semibold">
                  Allergens
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  From each ingredient’s setup. The chatbot uses these.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {allergens.length === 0 ? (
                  <p className="text-[13px] text-muted-foreground">
                    None recorded for these ingredients.
                  </p>
                ) : (
                  allergens.map((allergen) => (
                    <span
                      key={allergen}
                      className="flex h-8 items-center rounded-full bg-danger-soft px-3.5 text-[13px] font-semibold text-danger-foreground"
                    >
                      {allergen}
                    </span>
                  ))
                )}
              </div>
            </SurfaceCard>

            <SurfaceCard className="gap-2.5 p-6 lg:flex-1">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                This recipe is used for
              </h2>
              {recipeUsedFor.map((text) => (
                <p key={text} className="text-[13px] leading-[1.5]">
                  · {text}
                </p>
              ))}
            </SurfaceCard>
          </div>
        ) : (
          <SurfaceCard className="gap-3 p-6">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                Example order
              </h2>
              <p className="text-[12px] text-muted-foreground">
                {item.name}
                {example ? ` · ${example.name}` : ''}
              </p>
            </div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Deducted from stock when paid
            </p>
            <div className="flex flex-col gap-2 text-[13px]">
              {[...exampleTotals.entries()].map(([ingredientId, total]) => {
                const ingredient = byId.get(ingredientId)
                const extra = added.get(ingredientId)
                return (
                  <div
                    key={ingredientId}
                    className={cn(
                      'flex justify-between gap-3',
                      extra !== undefined && 'font-semibold',
                    )}
                  >
                    <span>{ingredient?.name}</span>
                    <span>
                      {formatNumber(total)} {ingredient?.unit}
                      {extra !== undefined ? (
                        <span className="font-normal text-success-foreground">
                          {' '}
                          (+{formatNumber(extra)})
                        </span>
                      ) : null}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-strong)] pt-[11px]">
              <span className="text-[13px] font-semibold">
                Cost of this order
              </span>
              <span className="text-[22px] font-bold">
                {formatRupiah(exampleCost)}
              </span>
            </div>
            <p className="text-[12px] text-muted-foreground">
              Guest pays {formatRupiah(guestPays)} · food cost{' '}
              {Math.round((exampleCost / guestPays) * 100)}%
            </p>
          </SurfaceCard>
        )}
      </div>

      <FloatingToast
        open={toastOpen}
        title="Recipe saved"
        description={`${item.name} will now deduct stock when an order is paid.`}
        onDismiss={() => setToastOpen(false)}
      />
    </div>
  )
}

export function RecipeEditorPage({ recipeId }: { recipeId: string }) {
  // Keyed so switching to another menu item starts from its saved recipe.
  return <Editor key={recipeId} recipeId={recipeId} />
}
