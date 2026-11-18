export interface ReportSearch {
  period?: '7d' | '30d' | 'custom' | undefined
  from?: string | undefined
  to?: string | undefined
}

export interface ShiftReportSearch extends ReportSearch {
  page: number
}

export function parseReportSearch(
  search: Record<string, unknown>,
): ReportSearch {
  const period =
    search.period === '7d' ||
    search.period === '30d' ||
    search.period === 'custom'
      ? search.period
      : undefined
  return {
    period,
    from: typeof search.from === 'string' ? search.from : undefined,
    to: typeof search.to === 'string' ? search.to : undefined,
  }
}

export function parseShiftReportSearch(
  search: Record<string, unknown>,
): ShiftReportSearch {
  return {
    ...parseReportSearch(search),
    page:
      typeof search.page === 'number' &&
      Number.isInteger(search.page) &&
      search.page > 0
        ? search.page
        : 1,
  }
}

export function resolveReportRange(search: ReportSearch, timezone: string) {
  const today = localDate(new Date(), timezone)
  if (search.period === 'custom') {
    if (!validDate(search.from) || !validDate(search.to))
      return { error: 'Pilih tanggal mulai dan selesai yang valid.' }
    if (search.from > search.to)
      return { error: 'Tanggal mulai tidak boleh setelah tanggal selesai.' }
    if (dayCount(search.from, search.to) > 366)
      return { error: 'Rentang laporan maksimal 366 hari.' }
    return { input: { from: search.from, to: search.to } }
  }
  const days = search.period === '30d' ? 30 : search.period === '7d' ? 7 : 1
  return { input: { from: addDays(today, 1 - days), to: today } }
}

export function localDate(date: Date, timezone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function validDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return (
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === value
  )
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export function dayCount(from: string, to: string) {
  return (
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000 +
    1
  )
}
