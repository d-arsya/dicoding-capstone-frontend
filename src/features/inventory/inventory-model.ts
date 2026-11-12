/* Domain types and pure helpers shared by every Module 3 page. */

export type Unit = 'kg' | 'g' | 'L' | 'ml' | 'pcs'

export interface Ingredient {
  id: string
  name: string
  /** The stock unit: purchases, batches and stock levels use it. */
  unit: Unit
  safeLevel: number
  /** Rupiah per stock unit, from the latest purchase. */
  costPerUnit: number
  /** Stock not backed by a batch (a negative balance after a short sale). */
  offset: number
  allergens: string[]
}

export interface Batch {
  id: string
  ingredientId: string
  /** `null` for stock that predates the purchase log. */
  purchaseId: string | null
  /** ISO date `YYYY-MM-DD`. */
  expDate: string
  quantity: number
  remaining: number
  costPerUnit: number
  /** Set by "Use first" on the EXP check. */
  useFirst: boolean
  discarded: boolean
}

export interface PurchaseLine {
  ingredientId: string
  batchId: string
  quantity: number
  total: number
  expDate: string
}

export interface Purchase {
  id: string
  /** ISO date. */
  date: string
  time: string
  supplier: string
  receipt: string
  /** Old purchases only carry a count; new ones carry their lines. */
  itemsLabel: string
  total: number
  addedBy: string
  lines: PurchaseLine[]
}

export type StockStatus = 'below-zero' | 'critical' | 'low' | 'safe'

/** The prototype "today". Everything date-relative is computed from it. */
export const TODAY = '2026-11-09'

export const EXP_WARNING_DAYS = 7

export function stockOf(
  ingredient: Ingredient,
  batches: readonly Batch[],
): number {
  const fromBatches = batches
    .filter(
      (batch) =>
        batch.ingredientId === ingredient.id &&
        !batch.discarded &&
        daysUntil(batch.expDate) >= 0,
    )
    .reduce((sum, batch) => sum + batch.remaining, 0)
  return roundQty(fromBatches + ingredient.offset)
}

export function statusOf(stock: number, safeLevel: number): StockStatus {
  if (stock < 0) return 'below-zero'
  if (stock < safeLevel * 0.25) return 'critical'
  if (stock < safeLevel * 0.75) return 'low'
  return 'safe'
}

export const statusLabels: Record<StockStatus, string> = {
  'below-zero': 'Below zero',
  critical: 'Critical',
  low: 'Low',
  safe: 'Safe',
}

/** Floating-point safe rounding for quantities (3 decimals). */
export function roundQty(value: number): number {
  return Math.round(value * 1000) / 1000
}

const MS_PER_DAY = 86_400_000

function utcDay(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

/** Whole days from {@link TODAY} to `iso` (negative when past). */
export function daysUntil(iso: string): number {
  return Math.round((utcDay(iso) - utcDay(TODAY)) / MS_PER_DAY)
}

const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function parts(iso: string): { day: number; month: string; year: number } {
  const [year, month, day] = iso.split('-').map(Number)
  return { day, month: monthNames[month - 1], year }
}

/** `2026-11-12` → `12 Nov 2026` */
export function formatDate(iso: string): string {
  const { day, month, year } = parts(iso)
  return `${day} ${month} ${year}`
}

/** `2026-11-12` → `12 Nov` */
export function formatDay(iso: string): string {
  const { day, month } = parts(iso)
  return `${day} ${month}`
}

export type ExpTone = 'expired' | 'warning' | 'safe'

export function expTone(iso: string): ExpTone {
  const days = daysUntil(iso)
  if (days < 0) return 'expired'
  return days <= EXP_WARNING_DAYS ? 'warning' : 'safe'
}

/** `3 days left`, `Tomorrow`, `1 day ago`, `181 days` */
export function expLabel(iso: string): string {
  const days = daysUntil(iso)
  if (days < 0) return days === -1 ? '1 day ago' : `${-days} days ago`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return days <= EXP_WARNING_DAYS ? `${days} days left` : `${days} days`
}

/** `9.7` → `9.7`, `0.0300` → `0.03`, negative uses a true minus. */
export function formatNumber(value: number): string {
  const rounded = Math.round(value * 1000) / 1000
  const text = Math.abs(rounded)
    .toFixed(3)
    .replace(/\.?0+$/, '')
  return `${rounded < 0 ? '−' : ''}${text}`
}

/** `9.7 kg`, `−0.03 kg`, `71 pcs`. */
export function formatQty(value: number, unit: Unit): string {
  return `${formatNumber(value)} ${unit}`
}

/** Like {@link formatQty} but shows small kg / L amounts as g / ml. */
export function formatQtySmart(value: number, unit: Unit): string {
  if (unit === 'kg' && Math.abs(value) < 1 && value !== 0) {
    return `${formatNumber(value * 1000)} g`
  }
  if (unit === 'L' && Math.abs(value) < 1 && value !== 0) {
    return `${formatNumber(value * 1000)} ml`
  }
  return formatQty(value, unit)
}

/** Rupiah per unit: `Rp 65.000 / kg` is built by the caller from this. */
export function perUnit(total: number, quantity: number): number | null {
  if (!Number.isFinite(quantity) || quantity <= 0) return null
  return Math.round(total / quantity)
}
