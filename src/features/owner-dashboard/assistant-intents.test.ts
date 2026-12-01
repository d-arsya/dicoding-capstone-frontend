import { describe, expect, it } from 'vitest'
import {
  healthSummary,
  intentShares,
  topCounts,
  totalMessages,
  unansweredLabel,
} from './assistant-intents'

const counts = {
  pemesanan: 6,
  tanya_menu: 2,
  info_resto: 1,
  keluhan: 1,
  sapaan_penutup: 0,
  di_luar_topik: 0,
  belum_berlabel: 0,
}

describe('intentShares', () => {
  it('computes basis points of all customer messages', () => {
    const shares = intentShares(counts)
    expect(totalMessages(counts)).toBe(10)
    expect(shares.find((row) => row.key === 'pemesanan')?.bps).toBe(6000)
    expect(shares.find((row) => row.key === 'keluhan')?.count).toBe(1)
  })

  it('returns null shares when there are no messages', () => {
    const empty = {
      ...counts,
      pemesanan: 0,
      tanya_menu: 0,
      info_resto: 0,
      keluhan: 0,
    }
    expect(intentShares(empty).every((row) => row.bps === null)).toBe(true)
  })
})

describe('healthSummary', () => {
  it('summarizes label sources and model vs LLM disagreement', () => {
    const summary = healthSummary({
      bySource: { aturan: 6, model: 3, llm: 1 },
      modelConfidence: [0, 0, 0, 0, 0, 0, 0, 1, 0, 2],
      llmChecked: 4,
      modelLlmDisagreed: 1,
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
    })
    expect(summary).toEqual({
      labeled: 10,
      aturanBps: 6000,
      modelBps: 3000,
      llmBps: 1000,
      disagreementBps: 2500,
    })
  })
})

describe('insight helpers', () => {
  it('sorts non-zero counts and names topics or intents', () => {
    expect(topCounts({ wifi: 2, promo: 0, jam_buka: 5 })).toEqual([
      { key: 'jam_buka', count: 5 },
      { key: 'wifi', count: 2 },
    ])
    expect(topCounts(null)).toEqual([])
    expect(unansweredLabel('promo')).toBe('Promo')
    expect(unansweredLabel('tanya_menu')).toBe('Tanya menu')
  })
})
