import { describe, expect, it } from 'vitest'
import { recommendationReason } from './recommendation-reason'

const names: Record<string, string> = { a: 'Gurame Bakar' }
const name = (id: string) => names[id]

describe('recommendationReason', () => {
  it('builds the reason from the source and the anchor menu', () => {
    expect(
      recommendationReason({ source: 'kurasi', anchor: 'a' }, 'siang', name),
    ).toBe('Cocok dengan Gurame Bakar')
    expect(
      recommendationReason(
        { source: 'pembelian_bersama', anchor: 'a' },
        'siang',
        name,
      ),
    ).toBe('Sering dipesan bersama Gurame Bakar')
    expect(
      recommendationReason({ source: 'terlaris', anchor: null }, 'malam', name),
    ).toBe('Paling laris malam ini')
    expect(
      recommendationReason({ source: 'andalan', anchor: null }, 'siang', name),
    ).toBe('Andalan kami')
    expect(
      recommendationReason(
        { source: 'terlaris_cadangan', anchor: null },
        'siang',
        name,
      ),
    ).toBe('Paling laris')
  })

  it('falls back gracefully when the anchor menu is unknown', () => {
    expect(
      recommendationReason({ source: 'kurasi', anchor: 'x' }, 'siang', name),
    ).toBe('Pilihan restoran')
  })
})
