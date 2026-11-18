import type { ReportingOverview } from '#/lib/api/reporting'

// Not `formatRupiah`: keeps the exact output owners saw (no-break space).
export const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export const integer = new Intl.NumberFormat('id-ID')

export function periodLabel(data: ReportingOverview) {
  return `${dateOnly(data.period.from)} – ${dateOnly(data.period.to)} · ${data.period.timezone}`
}

export function formatBps(value: number) {
  return `${(value / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`
}

export function unit(value: string) {
  if (value === 'milliliter') return 'ml'
  if (value === 'piece') return 'buah'
  return 'gram'
}

export function dateOnly(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

export function dateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
