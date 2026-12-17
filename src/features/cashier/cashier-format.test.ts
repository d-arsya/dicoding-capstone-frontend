import { describe, expect, it } from 'vitest'
import { statusLabel } from './cashier-format'

describe('cashier statusLabel', () => {
  it('maps each order status without shifting fulfillment action labels', () => {
    expect(statusLabel('paid')).toBe('dibayar')
    expect(statusLabel('processing')).toBe('diproses')
    expect(statusLabel('ready')).toBe('siap disajikan')
    expect(statusLabel('delivered')).toBe('selesai')
    expect(statusLabel('expired')).toBe('Kedaluwarsa')
    expect(statusLabel('voided')).toBe('Dibatalkan')
  })

  it('produces distinct next-step labels across paid -> processing -> ready -> delivered', () => {
    const nextActionButtons = ['processing', 'ready', 'delivered'].map(
      (nextStatus) => `Tandai ${statusLabel(nextStatus)}`,
    )
    expect(nextActionButtons).toEqual([
      'Tandai diproses',
      'Tandai siap disajikan',
      'Tandai selesai',
    ])
  })
})
