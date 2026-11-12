import { formatNumber, statusOf, stockOf } from '../inventory-model'
import type { Batch, Ingredient, StockStatus } from '../inventory-model'
import { ingredientNeed, packs } from './restock-fixtures'
import type { Horizon } from './restock-fixtures'

export interface PlanRow {
  ingredient: Ingredient
  need: number
  withSafety: number
  stock: number
  toBuy: number
  status: StockStatus
}

/** Quantities read better with fewer decimals as they get bigger. */
export function roundForDisplay(value: number): number {
  const digits = Math.abs(value) >= 10 ? 1 : 2
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function formatPlanQty(value: number, unit: string): string {
  return `${formatNumber(roundForDisplay(value))} ${unit}`
}

export function buildPlan(
  ingredients: readonly Ingredient[],
  batches: readonly Batch[],
  horizon: Horizon,
  safetyPercent: number,
): PlanRow[] {
  const rows: PlanRow[] = []
  for (const ingredient of ingredients) {
    const need = ingredientNeed[ingredient.id]?.[horizon]
    if (need === undefined) continue
    const stock = stockOf(ingredient, batches)
    const withSafety = need * (1 + safetyPercent / 100)
    rows.push({
      ingredient,
      need,
      withSafety,
      stock,
      toBuy: Math.max(0, roundForDisplay(withSafety - stock)),
      status: statusOf(stock, ingredient.safeLevel),
    })
  }
  // Most urgent first: below zero, then by how little stock covers the need.
  return rows.sort((a, b) => a.stock / a.need - b.stock / b.need)
}

/** Round an amount up to whole packs for the supplier. */
export function roundToPacks(ingredientId: string, amount: number): number {
  const pack = packs[ingredientId]
  if (!pack || amount <= 0) return amount
  return (
    Math.round(Math.ceil(amount / pack.size - 1e-9) * pack.size * 1000) / 1000
  )
}
