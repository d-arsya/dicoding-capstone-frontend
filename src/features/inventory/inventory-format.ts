import type { StockOpnameStatus } from '#/lib/api/inventory'

export const PAGE_SIZE = 20

export const unitLabels = {
  gram: 'gram',
  milliliter: 'ml',
  piece: 'buah',
} as const

export const stockLabels = {
  in_stock: 'Tersedia',
  low_stock: 'Menipis',
  out_of_stock: 'Habis',
} as const

export const purchaseLabels = {
  draft: 'Draf',
  received: 'Diterima',
  cancelled: 'Dibatalkan',
} as const

export const opnameStatusLabels: Record<StockOpnameStatus, string> = {
  counting: 'Sedang dihitung',
  posted: 'Diposting',
  cancelled: 'Dibatalkan',
}

export function opnameStatusBadge(status: StockOpnameStatus) {
  if (status === 'posted') return 'success'
  if (status === 'counting') return 'warning'
  return 'neutral'
}

export function formatDate(value: string | null) {
  if (!value) return 'Tanpa kedaluwarsa'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

export function formatDateTime(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
