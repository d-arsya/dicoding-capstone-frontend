/*
 * Hardcoded prototype data transcribed from the Figma "1.1 Tax" frames.
 * Synthetic sample data; replaced by the restaurant-config / tax-rate API.
 */

export type TaxType = 'PB1' | 'PPN'

export interface TaxTypeOption {
  value: TaxType
  description: string
}

export const taxTypeOptions: readonly TaxTypeOption[] = [
  { value: 'PB1', description: 'Restaurant tax (Pajak Restoran)' },
  { value: 'PPN', description: 'Value added tax' },
]

export interface TaxHistoryRow {
  id: string
  dateTime: string
  change: string
  /** Muted suffix after the change, e.g. "first setup". */
  changeNote?: string
  by: string
  role: 'Owner' | 'Admin'
  isNew?: boolean
}

export const initialTax = {
  type: 'PB1' as TaxType,
  rate: 10,
  lastChanged: '1 Oct 2026, 09:15 by Rina A.',
}

export const taxHistoryFixture: readonly TaxHistoryRow[] = [
  {
    id: 'change-2',
    dateTime: '1 Oct 2026 · 09:15',
    change: 'PPN 11% → PB1 10%',
    by: 'Rina A.',
    role: 'Owner',
  },
  {
    id: 'change-1',
    dateTime: '14 Aug 2026 · 08:02',
    change: 'PPN 11%',
    changeNote: 'first setup',
    by: 'Dimas P.',
    role: 'Admin',
  },
]

/** The prototype clock: what "now" is when a change is saved. */
export const prototypeNow = {
  historyStamp: '9 Nov 2026 · 14:32',
  time: '14:32',
  actor: 'Rina A.',
  actorRole: 'Owner' as const,
}

export const sampleOrder = {
  reference: '#BB-27862 · Table T-04',
  lines: [
    { id: 'latte', name: 'Iced Caramel Latte', quantity: 1, amount: 48_000 },
    {
      id: 'rice-bowl',
      name: 'Chicken Rice Bowl',
      quantity: 1,
      amount: 102_000,
    },
    { id: 'croissant', name: 'Butter Croissant', quantity: 2, amount: 62_000 },
  ],
}

export const rateUsages = [
  {
    id: 'qr-menu',
    title: 'Guest QR menu',
    description: 'Added at checkout, before guests pay',
    icon: 'qr',
  },
  {
    id: 'pos',
    title: 'Counter POS & receipts',
    description: 'Order panel, bills and printed receipts',
    icon: 'receipt',
  },
  {
    id: 'dashboard',
    title: 'Owner dashboard',
    description: 'Tax recap uses each order’s own rate',
    icon: 'chart',
  },
] as const
