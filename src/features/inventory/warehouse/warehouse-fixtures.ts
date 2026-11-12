/*
 * Hardcoded prototype data for the Warehouse pages: the "Deducted today" feed,
 * per-ingredient usage logs and the below-zero event history. Stock numbers
 * themselves come from the shared inventory store.
 */

export interface DeductionEntry {
  order: string
  place: string
  time: string
  item: string
  /** e.g. `Chicken −0.15 kg · Rice −0.18 kg · Eggs −1` */
  summary: string
  /** Shown in red under the summary when stock ran short. */
  shortNote?: string
}

export const deductedToday: readonly DeductionEntry[] = [
  {
    order: '#FH-27906',
    place: 'T-04',
    time: '14:05',
    item: 'Chicken Rice Bowl ×1',
    summary: 'Chicken −0.15 kg · Rice −0.18 kg · Eggs −1',
  },
  {
    order: '#FH-27905',
    place: 'TR-02',
    time: '13:52',
    item: 'Truffle Fries ×3',
    summary: 'Shoestring potato −0.45 kg · Truffle oil −0.03 L',
    shortNote: 'Parmesan short by 0.03 kg',
  },
  {
    order: '#FH-27904',
    place: 'T-06',
    time: '13:41',
    item: 'Matcha Latte ×2',
    summary: 'Matcha −0.016 kg · Fresh milk −0.4 L',
  },
  {
    order: '#FH-27903',
    place: 'VIP-01',
    time: '13:30',
    item: 'Chicken Rice Bowl ×4',
    summary: 'Chicken −0.60 kg from 2 batches',
  },
]

export interface UsageBatchPart {
  batchId: string
  quantity: number
  usedUp?: boolean
}

export interface UsageEntry {
  ingredientId: string
  /** ISO date. */
  date: string
  time: string
  order: string
  item: string
  taken: number
  batches: readonly UsageBatchPart[]
  /** Order that crossed two batches. */
  highlight?: boolean
}

export const usageLog: readonly UsageEntry[] = [
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-09',
    time: '14:05',
    order: '#FH-27906',
    item: 'Chicken Rice Bowl ×1',
    taken: 0.15,
    batches: [{ batchId: 'B-1109-021', quantity: 0.15 }],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-09',
    time: '13:30',
    order: '#FH-27903',
    item: 'Chicken Rice Bowl ×4',
    taken: 0.6,
    highlight: true,
    batches: [
      { batchId: 'B-1106-011', quantity: 0.45, usedUp: true },
      { batchId: 'B-1109-021', quantity: 0.15 },
    ],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-09',
    time: '12:50',
    order: '#FH-27899',
    item: 'Chicken Rice Bowl ×2',
    taken: 0.3,
    batches: [{ batchId: 'B-1106-011', quantity: 0.3 }],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-09',
    time: '12:15',
    order: '#FH-27896',
    item: 'Chicken Rice Bowl ×1',
    taken: 0.15,
    batches: [{ batchId: 'B-1106-011', quantity: 0.15 }],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-09',
    time: '11:40',
    order: '#FH-27890',
    item: 'Chicken Rice Bowl ×2',
    taken: 0.3,
    batches: [{ batchId: 'B-1106-011', quantity: 0.3 }],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-08',
    time: '19:20',
    order: '#FH-27871',
    item: 'Chicken Rice Bowl ×3',
    taken: 0.45,
    batches: [{ batchId: 'B-1106-011', quantity: 0.45 }],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-08',
    time: '12:35',
    order: '#FH-27852',
    item: 'Chicken Rice Bowl ×5',
    taken: 0.75,
    batches: [{ batchId: 'B-1106-011', quantity: 0.75 }],
  },
  {
    ingredientId: 'chicken-thigh',
    date: '2026-11-07',
    time: '18:45',
    order: '#FH-27820',
    item: 'Chicken Rice Bowl ×6',
    taken: 0.9,
    batches: [{ batchId: 'B-1106-011', quantity: 0.9 }],
  },
]

/** When a batch ran out today; used for the "Used up at 13:30" status. */
export const usedUpAt: Readonly<Record<string, string>> = {
  'B-1106-011': '13:30',
}

export interface StockEvent {
  time: string
  order?: string
  text: string
  /** Red emphasis appended to the text. */
  alert?: string
  change: string | null
  after: string
  flagged?: boolean
}

/** Why Parmesan reads below zero (Figma: "What happened"). */
export const parmesanEvents: readonly StockEvent[] = [
  {
    time: '13:52',
    order: '#FH-27905',
    text: ' · Truffle Fries ×3 · ',
    alert: 'no batch left, 0.03 kg short',
    change: '−0.03 kg',
    after: '−0.03 kg',
    flagged: true,
  },
  {
    time: '12:44',
    order: '#FH-27897',
    text: ' · Truffle Fries ×2 · B-1101-004 used up',
    change: '−0.02 kg',
    after: '0.00 kg',
  },
  {
    time: '11:20',
    order: '#FH-27887',
    text: ' · Truffle Fries ×1',
    change: '−0.01 kg',
    after: '0.02 kg',
  },
  {
    time: '09:46',
    text: 'Truffle Fries recipe saved · 10 g parmesan per portion',
    change: null,
    after: '0.03 kg',
  },
]

export const commonReasons: readonly string[] = [
  'A delivery arrived but wasn’t logged as a purchase',
  'The recipe amount is lower than what the kitchen really uses',
  'The last count or opname was off',
]

export const whereItShows: readonly { label: string; tone: 'red' | 'amber' }[] =
  [
    { label: 'Warehouse list, at the top', tone: 'red' },
    { label: 'Next Stock Opname, pre-selected', tone: 'red' },
    { label: 'Owner dashboard, stock alerts', tone: 'red' },
    { label: 'Restock suggestions, added to the list', tone: 'amber' },
  ]
