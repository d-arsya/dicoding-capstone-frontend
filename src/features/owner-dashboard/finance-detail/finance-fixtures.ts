/*
 * Hardcoded prototype data transcribed from Figma frame "5c Dashboard ·
 * finance detail" (today). Synthetic sample data; the real ledger
 * (gross → net → gross profit) will come from the backend, never from the
 * client.
 */

export interface LedgerExclusion {
  id: string
  label: string
  amount: number
}

export interface TaxRecapRow {
  id: string
  rate: string
  window: string
  orders: number
  subtotal: number
  tax: number
}

export interface HppCategory {
  id: string
  name: string
  amount: number
}

export interface PurchaseReceipt {
  id: string
  label: string
  amount: number
}

const taxRecapRows: readonly TaxRecapRow[] = [
  {
    id: 'pb1-10',
    rate: 'PB1 10%',
    window: '07:00 – 14:31',
    orders: 29,
    subtotal: 2_480_000,
    tax: 248_000,
  },
  {
    id: 'pb1-11',
    rate: 'PB1 11%',
    window: '14:32 – now',
    orders: 39,
    subtotal: 3_500_000,
    tax: 385_000,
  },
]

export const financeTodaySnapshot = {
  paidOrders: 68,
  grossSales: 6_613_000,
  taxCollected: 633_000,
  netRevenue: 5_980_000,
  exclusions: [
    { id: 'voids', label: 'Voided orders · 2', amount: 214_000 },
    { id: 'refund', label: 'Partial refund · 1', amount: 48_000 },
    { id: 'discounts', label: 'Discounts and vouchers', amount: 182_400 },
  ] satisfies readonly LedgerExclusion[],
  hpp: 1_495_000,
  grossProfit: 4_485_000,
  grossProfitNote: '75% of net revenue',
  taxRecap: {
    note: 'Rate changed today at 14:32',
    rows: taxRecapRows,
    totals: {
      orders: taxRecapRows.reduce((sum, row) => sum + row.orders, 0),
      subtotal: taxRecapRows.reduce((sum, row) => sum + row.subtotal, 0),
      tax: taxRecapRows.reduce((sum, row) => sum + row.tax, 0),
    },
  },
  hppByCategory: [
    { id: 'mains', name: 'Mains', amount: 860_000 },
    { id: 'coffee', name: 'Coffee', amount: 470_000 },
    { id: 'bakery', name: 'Bakery', amount: 165_000 },
  ] satisfies readonly HppCategory[],
  purchases: [
    {
      id: 'po-1109-01',
      label: 'PO-1109-01 · Pasar Pagi Fresh',
      amount: 812_000,
    },
    {
      id: 'po-1109-02',
      label: 'PO-1109-02 · CV Ayam Segar',
      amount: 1_409_000,
    },
  ] satisfies readonly PurchaseReceipt[],
}
