import { afterEach, describe, expect, it, vi } from 'vitest'
import { percent, seconds, usd } from './reporting-format'
import {
  reportSearchSchema,
  resolveAssistantRange,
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

describe('assistant report range', () => {
  it('allows presets up to 30 days and rejects data older than retention', () => {
    vi.useFakeTimers({ now: new Date('2026-11-23T05:00:00Z') })
    const tz = 'Asia/Jakarta'

    expect(resolveAssistantRange({ period: '30d' }, tz)).toEqual({
      input: { from: '2026-10-25', to: '2026-11-23' },
    })
    expect(
      resolveAssistantRange(
        { period: 'custom', from: '2026-10-24', to: '2026-10-30' },
        tz,
      ).error,
    ).toContain('2026-10-25')
    expect(
      resolveAssistantRange(
        { period: 'custom', from: '2026-11-20', to: '2026-11-19' },
        tz,
      ).error,
    ).toBe('Tanggal mulai tidak boleh setelah tanggal selesai.')
  })
})

describe('assistant number formats', () => {
  it('formats durations, ratios, and small LLM costs', () => {
    expect(seconds(2400)).toBe('2,4 dtk')
    expect(seconds(null)).toBe('–')
    expect(percent(7500)).toBe('75%')
    expect(percent(null)).toBe('–')
    expect(usd.format(0.0035)).toBe('$0.0035')
    expect(usd.format(1.5)).toBe('$1.50')
  })
})
