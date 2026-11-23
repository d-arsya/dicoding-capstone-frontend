import { percent, seconds } from '#/features/owner-dashboard/reporting-format'

/** Ambang sorotan "Perlu dicek" di tabel tenant. */
export const PROBLEM_FAILURE_BPS = 500
export const PROBLEM_FIRST_TEXT_P95_MS = 8_000

type TenantMetrics = {
  name: string
  conversations: number
  sessionsWithOrder: number
  failureBps: number | null
  firstTextP95Ms: number | null
  costUsd: number
}

export type TenantSortKey =
  | 'name'
  | 'conversations'
  | 'sessionsWithOrder'
  | 'failureBps'
  | 'firstTextP95Ms'
  | 'costUsd'
export type SortDirection = 'asc' | 'desc'

/** Alasan sebuah tenant perlu dicek; kosong bila tidak ada masalah. */
export function tenantProblems(tenant: TenantMetrics): string[] {
  const problems: string[] = []
  if (tenant.failureBps !== null && tenant.failureBps > PROBLEM_FAILURE_BPS)
    problems.push(`Galat ${percent(tenant.failureBps)}`)
  if (
    tenant.firstTextP95Ms !== null &&
    tenant.firstTextP95Ms > PROBLEM_FIRST_TEXT_P95_MS
  )
    problems.push(`Teks pertama p95 ${seconds(tenant.firstTextP95Ms)}`)
  return problems
}

/** Nilai kosong (tenant tanpa percakapan) selalu di bawah, apa pun arahnya. */
export function sortTenants<T extends TenantMetrics>(
  tenants: readonly T[],
  key: TenantSortKey,
  direction: SortDirection,
): T[] {
  const factor = direction === 'asc' ? 1 : -1
  return [...tenants].sort((left, right) => {
    if (key === 'name') return factor * left.name.localeCompare(right.name)
    const a = left[key]
    const b = right[key]
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1
    return factor * (a - b) || left.name.localeCompare(right.name)
  })
}

/** Perkiraan biaya 30 hari dari rata-rata harian periode terpilih. */
export function monthlyProjection(costUsd: number, days: number) {
  return days > 0 ? (costUsd / days) * 30 : 0
}

/** Perubahan dalam basis poin; null bila tidak ada pembanding yang bermakna. */
export function changeBps(current: number, previous: number | undefined) {
  if (previous === undefined || previous === 0) return null
  return Math.round(((current - previous) / previous) * 10_000)
}

export function changeLabel(bps: number | null, days: number) {
  if (bps === null) return 'Belum ada pembanding'
  const arrow = bps > 0 ? '▲' : bps < 0 ? '▼' : '='
  return `${arrow} ${percent(Math.abs(bps))} dari ${days} hari sebelumnya`
}
