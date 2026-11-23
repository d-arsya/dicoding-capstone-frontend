import { z } from 'zod'

// Invalid URL values fall back instead of failing the route.
export const reportSearchSchema = z.object({
  period: z.enum(['7d', '30d', 'custom']).optional().catch(undefined),
  from: z.string().optional().catch(undefined),
  to: z.string().optional().catch(undefined),
})

export const shiftReportSearchSchema = reportSearchSchema.extend({
  page: z.number().int().positive().default(1).catch(1),
})

export type ReportSearch = z.infer<typeof reportSearchSchema>
export type ShiftReportSearch = z.infer<typeof shiftReportSearchSchema>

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

/** Percakapan disimpan 30 hari, jadi laporan Asisten AI tidak bisa lebih jauh dari itu. */
export const ASSISTANT_RETENTION_DAYS = 30

export function resolveAssistantRange(search: ReportSearch, timezone: string) {
  const range = resolveReportRange(search, timezone)
  if (!range.input) return range
  const oldest = addDays(
    localDate(new Date(), timezone),
    1 - ASSISTANT_RETENTION_DAYS,
  )
  if (range.input.from < oldest)
    return {
      error: `Data percakapan hanya disimpan ${ASSISTANT_RETENTION_DAYS} hari. Pilih tanggal mulai ${oldest} atau setelahnya.`,
    }
  return range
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
