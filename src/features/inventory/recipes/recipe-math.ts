import { formatNumber, roundQty } from '../inventory-model'
import type { Ingredient, Unit } from '../inventory-model'
import type { MenuItem } from './recipes-fixtures'

type Dimension = 'weight' | 'volume' | 'count'

const units: Record<Unit, { dimension: Dimension; toBase: number }> = {
  g: { dimension: 'weight', toBase: 0.001 },
  kg: { dimension: 'weight', toBase: 1 },
  ml: { dimension: 'volume', toBase: 0.001 },
  L: { dimension: 'volume', toBase: 1 },
  pcs: { dimension: 'count', toBase: 1 },
}

export const recipeUnits: readonly Unit[] = ['g', 'kg', 'ml', 'L', 'pcs']

/** The unit a recipe line is usually written in for a given stock unit. */
export function defaultRecipeUnit(stockUnit: Unit): Unit {
  if (stockUnit === 'kg') return 'g'
  if (stockUnit === 'L') return 'ml'
  return stockUnit
}

export function unitsMatch(unit: Unit, stockUnit: Unit): boolean {
  return units[unit].dimension === units[stockUnit].dimension
}

/** Amount in the ingredient's stock unit, or `null` when the units differ. */
export function toStockUnit(
  amount: number,
  unit: Unit,
  stockUnit: Unit,
): number | null {
  if (!unitsMatch(unit, stockUnit)) return null
  return roundQty((amount * units[unit].toBase) / units[stockUnit].toBase)
}

export function parseAmount(text: string): number | null {
  const value = Number(text.replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(value) && value > 0
    ? value
    : null
}

export interface LineLike {
  ingredientId: string
  amount: string
  unit: Unit
}

export interface LineView {
  /** Quantity deducted in the stock unit, `null` when it can't be computed. */
  deducted: number | null
  deductedLabel: string
  cost: number
  error: 'unit' | 'amount' | null
}

/** Derived numbers for one recipe line. */
export function viewLine(
  line: LineLike,
  ingredient: Ingredient | undefined,
): LineView {
  const amount = parseAmount(line.amount)
  if (!ingredient) {
    return { deducted: null, deductedLabel: '—', cost: 0, error: 'amount' }
  }
  if (!unitsMatch(line.unit, ingredient.unit)) {
    return { deducted: null, deductedLabel: '—', cost: 0, error: 'unit' }
  }
  if (amount === null) {
    return { deducted: null, deductedLabel: '—', cost: 0, error: 'amount' }
  }
  const deducted = toStockUnit(amount, line.unit, ingredient.unit) ?? 0
  return {
    deducted,
    deductedLabel: `${formatNumber(deducted)} ${ingredient.unit}`,
    cost: Math.round(deducted * ingredient.costPerUnit),
    error: null,
  }
}

/** Cost per portion of a menu item's base recipe, from current ingredient prices. */
export function recipeCost(
  item: MenuItem,
  byId: ReadonlyMap<string, Ingredient>,
): number {
  return (item.lines ?? []).reduce(
    (sum, line) => sum + viewLine(line, byId.get(line.ingredientId)).cost,
    0,
  )
}
