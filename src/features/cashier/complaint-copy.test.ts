import { describe, expect, it } from 'vitest'
import { minutesAgo } from './complaint-copy'

describe('minutesAgo', () => {
  const now = new Date('2026-12-01T12:00:00Z').getTime()

  it('describes how long a complaint has been waiting', () => {
    expect(minutesAgo('2026-12-01T11:59:40Z', now)).toBe('baru saja')
    expect(minutesAgo('2026-12-01T11:53:00Z', now)).toBe('7 menit lalu')
    expect(minutesAgo('2026-12-01T09:30:00Z', now)).toBe('2 jam lalu')
  })
})
