/*
 * Hardcoded prototype data transcribed from the Figma "1.3 Tables" frames.
 * Synthetic sample data. The Figma list shows 12 cards but its filter counts
 * add up to 14 (Terrace 4, VIP 2), so TR-04 and VIP-02 are added to match.
 */

export type TableArea = 'Indoor' | 'Terrace' | 'VIP'

export const tableAreas: readonly TableArea[] = ['Indoor', 'Terrace', 'VIP']

export interface TableRegeneration {
  reason: string
  oldCode: string
  turnedOffAt: string
}

export interface TableRecord {
  /** URL-safe slug of the name, e.g. `t-04`. */
  id: string
  name: string
  area: TableArea
  seats: number
  printed: boolean
  /** The unique part of the QR link. */
  code: string
  qrCreated: string
  lastPrinted: string | null
  regeneration: TableRegeneration | null
}

/** The prototype clock and user used when an action is "performed now". */
export const tablesNow = {
  time: '14:57',
  actor: 'Rina A.',
}

export const regenerationReasons = [
  'QR photo shared outside the restaurant',
  'Card damaged or lost',
  'Other',
] as const

export function slugify(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-')
}

/** `order.banyubening.example/order?table=T04&code=k7Qm2x` */
export function qrLink(table: Pick<TableRecord, 'name' | 'code'>): string {
  return `order.banyubening.example/order?table=${table.name.replace(/-/g, '')}&code=${table.code}`
}

const printedSetup = '1 Oct 2026, 09:20'
const printedBy = '1 Oct 2026 by Rina A.'

function makeTable(
  name: string,
  area: TableArea,
  seats: number,
  code: string,
  printed = true,
): TableRecord {
  return {
    id: slugify(name),
    name,
    area,
    seats,
    printed,
    code,
    qrCreated: printed ? printedSetup : '3 Nov 2026, 16:05',
    lastPrinted: printed ? printedBy : null,
    regeneration: null,
  }
}

export const initialTables: readonly TableRecord[] = [
  makeTable('T-01', 'Indoor', 2, 'a3Fw9z'),
  makeTable('T-02', 'Indoor', 2, 'p8Lm1d'),
  makeTable('T-03', 'Indoor', 4, 'c5Vn7q'),
  makeTable('T-04', 'Indoor', 4, 'k7Qm2x'),
  makeTable('T-05', 'Indoor', 4, 'h2Zr6t'),
  makeTable('T-06', 'Indoor', 6, 'u9Bd4s'),
  makeTable('T-07', 'Indoor', 4, 'y1Kc8e', false),
  makeTable('T-08', 'Indoor', 4, 'e6Tj3w'),
  makeTable('TR-01', 'Terrace', 2, 'm4Xa5n'),
  makeTable('TR-02', 'Terrace', 2, 'r7Hp2v'),
  makeTable('TR-03', 'Terrace', 4, 'g3Ds9b', false),
  makeTable('TR-04', 'Terrace', 4, 'w8Nf6j'),
  makeTable('VIP-01', 'VIP', 8, 'z2Qy4c'),
  makeTable('VIP-02', 'VIP', 8, 'b5Lt1k'),
]

/** Deterministic stand-ins for freshly generated QR codes. */
export const freshCodes = ['Rb83nW', 'Xk42pL', 'Qz91mD', 'Vt57hS'] as const
