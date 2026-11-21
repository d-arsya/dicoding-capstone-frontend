import { describe, expect, it } from 'vitest'
import { formatRupiah, formatThousands } from './format'

describe('rupiah formatting', () => {
  it('groups thousands with dots and prefixes Rp', () => {
    expect(formatRupiah(5_980_000)).toBe('Rp 5.980.000')
    expect(formatThousands(64_000)).toBe('64.000')
  })

  it('uses a true minus sign before Rp for negative amounts', () => {
    expect(formatRupiah(-1_500)).toBe('−Rp 1.500')
  })

  it('formats zero without a sign', () => {
    expect(formatRupiah(0)).toBe('Rp 0')
  })
})
