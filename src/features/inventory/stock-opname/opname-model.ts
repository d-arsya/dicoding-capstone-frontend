/* Domain types, fixtures and pure helpers for Stock Opname. */
import { formatRupiah } from '#/lib/format'
import { roundQty } from '../inventory-model'
import type { Ingredient, Unit } from '../inventory-model'

export const lossReasons = [
  'Damaged',
  'Shrinkage',
  'Spilled',
  'Expired',
] as const
export type LossReason = (typeof lossReasons)[number]
export type OpnameReason = LossReason | 'Count correction'

export type SheetStatus = 'counting' | 'review' | 'posted' | 'reviewed'
export type OpnameScope = 'full' | 'selected'

export interface SheetLine {
  ingredientId: string
  /** System stock when the count started (the snapshot). */
  system: number
  /** Raw text; empty means not counted yet. */
  counted: string
  reason: OpnameReason | null
  note: string
  flagged: boolean
}

export interface OpnameSheet {
  id: string
  date: string
  scope: OpnameScope
  status: SheetStatus
  snapshotTime: string
  postedTime: string | null
  countedBy: string
  lines: SheetLine[]
}

export interface PastCount {
  id: string
  date: string
  time: string
  scope: OpnameScope
  count: number
  /** Net loss in rupiah, positive when stock was lost. */
  netLoss: number
  countedBy: string
}

export const pastCounts: readonly PastCount[] = [
  {
    id: 'SO-1102-01',
    date: '2026-11-02',
    time: '21:40',
    scope: 'full',
    count: 46,
    netLoss: 61_000,
    countedBy: 'Dimas P.',
  },
  {
    id: 'SO-1026-01',
    date: '2026-10-26',
    time: '21:35',
    scope: 'full',
    count: 46,
    netLoss: 48_500,
    countedBy: 'Dimas P.',
  },
  {
    id: 'SO-1021-01',
    date: '2026-10-21',
    time: '15:10',
    scope: 'selected',
    count: 3,
    netLoss: 12_000,
    countedBy: 'Rina A.',
  },
  {
    id: 'SO-1019-01',
    date: '2026-10-19',
    time: '21:45',
    scope: 'full',
    count: 45,
    netLoss: 73_200,
    countedBy: 'Dimas P.',
  },
]

/** Prototype clock for a count started and posted this evening. */
export const SNAPSHOT_TIME = '21:30'
export const POSTED_TIME = '21:58'
export const COUNTER = 'Dimas P.'
export const SELECTED_LIMIT = 10

export const reasonHelp: readonly { name: string; text: string }[] = [
  { name: 'Damaged', text: 'broken, cracked or spoiled before EXP' },
  { name: 'Shrinkage', text: 'trim, evaporation, portioning' },
  { name: 'Spilled', text: 'dropped or spilled in use' },
  { name: 'Expired', text: 'past EXP date' },
]

export type DiffKind = 'loss' | 'gain' | 'match'

export interface LineResult {
  counted: number | null
  diff: number | null
  /** Rupiah value of the difference (negative for a loss). */
  value: number
  kind: DiffKind | null
}

export function parseCount(text: string): number | null {
  const value = Number(text.replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(value) && value >= 0
    ? value
    : null
}

export function resultOf(
  line: SheetLine,
  ingredient: Ingredient | undefined,
): LineResult {
  const counted = parseCount(line.counted)
  if (counted === null || !ingredient) {
    return { counted: null, diff: null, value: 0, kind: null }
  }
  const diff = roundQty(counted - line.system)
  return {
    counted,
    diff,
    value: Math.round(diff * ingredient.costPerUnit),
    kind: diff < 0 ? 'loss' : diff > 0 ? 'gain' : 'match',
  }
}

/** The reason a line carries once counted: gains are corrections. */
export function reasonFor(
  line: SheetLine,
  result: LineResult,
): OpnameReason | null {
  if (result.kind === 'gain') return 'Count correction'
  return result.kind === 'loss' ? line.reason : null
}

export interface SheetTotals {
  counted: number
  withDifference: number
  losses: { items: number; value: number }
  corrections: { items: number; value: number }
  net: number
  missingReasons: number
}

export function totalsOf(
  lines: readonly SheetLine[],
  byId: ReadonlyMap<string, Ingredient>,
): SheetTotals {
  const totals: SheetTotals = {
    counted: 0,
    withDifference: 0,
    losses: { items: 0, value: 0 },
    corrections: { items: 0, value: 0 },
    net: 0,
    missingReasons: 0,
  }
  for (const line of lines) {
    const result = resultOf(line, byId.get(line.ingredientId))
    if (result.kind === null) continue
    totals.counted += 1
    if (result.kind === 'match') continue
    totals.withDifference += 1
    totals.net += result.value
    if (result.kind === 'loss') {
      totals.losses.items += 1
      totals.losses.value += result.value
      if (line.reason === null) totals.missingReasons += 1
    } else {
      totals.corrections.items += 1
      totals.corrections.value += result.value
    }
  }
  return totals
}

/** `7.20` for kg / L, `58` for pieces; negatives use a true minus. */
export function fmtStock(value: number, unit: Unit): string {
  const text =
    unit === 'pcs'
      ? String(Math.round(Math.abs(value)))
      : Math.abs(value).toFixed(2)
  return `${value < 0 ? '−' : ''}${text}`
}

export function fmtDiff(diff: number, unit: Unit, withUnit = false): string {
  if (diff === 0) return '0'
  const sign = diff < 0 ? '−' : '+'
  const body =
    unit === 'pcs'
      ? String(Math.round(Math.abs(diff)))
      : Math.abs(diff).toFixed(2)
  return `${sign}${body}${withUnit ? ` ${unit}` : ''}`
}

export function fmtSignedRupiah(value: number): string {
  if (value === 0) return formatRupiah(0)
  return `${value < 0 ? '−' : '+'}${formatRupiah(Math.abs(value))}`
}

export function fmtNetRupiah(value: number): string {
  return `${value < 0 ? '−' : ''}${formatRupiah(Math.abs(value))}`
}
