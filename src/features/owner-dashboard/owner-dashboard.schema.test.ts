import { describe, expect, it } from 'vitest'
import { customRangeSchema } from './owner-dashboard.schema'

const issue = (from: string, to: string) =>
  customRangeSchema.safeParse({ from, to }).error?.issues[0]

describe('owner dashboard schemas', () => {
  it('accepts a range of up to 366 days, inclusive', () => {
    expect(issue('2026-01-01', '2026-01-01')).toBeUndefined()
    expect(issue('2024-01-01', '2024-12-31')).toBeUndefined()
  })

  it('reports reversed or invalid dates on the end date', () => {
    for (const [from, to] of [
      ['2026-02-02', '2026-02-01'],
      ['2026-02-30', '2026-03-01'],
      ['', '2026-03-01'],
    ] as const) {
      expect(issue(from, to)).toMatchObject({
        path: ['to'],
        message: 'Periksa kembali tanggal mulai dan selesai.',
      })
    }
  })

  it('rejects a range longer than 366 days', () => {
    expect(issue('2025-01-01', '2026-01-02')?.message).toBe(
      'Rentang laporan maksimal 366 hari.',
    )
  })
})
