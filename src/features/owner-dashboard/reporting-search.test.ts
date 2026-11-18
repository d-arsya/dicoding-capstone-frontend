import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  reportSearchSchema,
  resolveReportRange,
  shiftReportSearchSchema,
} from './reporting-search'

afterEach(() => {
  vi.useRealTimers()
})

describe('report search schemas', () => {
  it('drops invalid values instead of failing the route', () => {
    expect(
      reportSearchSchema.parse({ period: 'year', from: 7, to: '2026-11-18' }),
    ).toEqual({ period: undefined, from: undefined, to: '2026-11-18' })
    expect(shiftReportSearchSchema.parse({ page: -2 }).page).toBe(1)
    expect(shiftReportSearchSchema.parse({}).page).toBe(1)
    expect(shiftReportSearchSchema.parse({ page: 3 }).page).toBe(3)
  })
})

describe('resolveReportRange', () => {
  it('uses the tenant-local day for presets', () => {
    vi.useFakeTimers()
    // 18:00 UTC on 17 Nov is already 18 Nov in Jakarta.
    vi.setSystemTime(new Date('2026-11-17T18:00:00Z'))
    expect(resolveReportRange({}, 'Asia/Jakarta')).toEqual({
      input: { from: '2026-11-18', to: '2026-11-18' },
    })
    expect(resolveReportRange({ period: '7d' }, 'Asia/Jakarta')).toEqual({
      input: { from: '2026-11-12', to: '2026-11-18' },
    })
  })

  it('validates custom ranges', () => {
    const custom = (from: string, to: string) =>
      resolveReportRange({ period: 'custom', from, to }, 'Asia/Jakarta')
    expect(custom('2026-11-18', '2026-11-01')).toEqual({
      error: 'Tanggal mulai tidak boleh setelah tanggal selesai.',
    })
    expect(custom('2025-01-01', '2026-11-18')).toEqual({
      error: 'Rentang laporan maksimal 366 hari.',
    })
    expect(custom('2026-02-30', '2026-03-01')).toEqual({
      error: 'Pilih tanggal mulai dan selesai yang valid.',
    })
    expect(custom('2026-11-01', '2026-11-18')).toEqual({
      input: { from: '2026-11-01', to: '2026-11-18' },
    })
  })
})
