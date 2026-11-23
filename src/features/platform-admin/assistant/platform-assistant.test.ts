import { describe, expect, it } from 'vitest'
import {
  changeBps,
  changeLabel,
  monthlyProjection,
  sortTenants,
  tenantProblems,
} from './platform-assistant'

const tenant = (
  name: string,
  overrides: Partial<Parameters<typeof tenantProblems>[0]> = {},
) => ({
  name,
  conversations: 10,
  sessionsWithOrder: 2,
  failureBps: 0,
  firstTextP95Ms: 3_000,
  costUsd: 0.01,
  ...overrides,
})

describe('platform assistant helpers', () => {
  it('flags tenants with many failures or slow first replies', () => {
    expect(tenantProblems(tenant('A'))).toEqual([])
    expect(
      tenantProblems(tenant('B', { failureBps: 700, firstTextP95Ms: 9_100 })),
    ).toEqual(['Galat 7%', 'Teks pertama p95 9,1 dtk'])
    expect(
      tenantProblems(tenant('C', { failureBps: null, firstTextP95Ms: null })),
    ).toEqual([])
  })

  it('sorts by metric and keeps empty values last', () => {
    const rows = [
      tenant('A', { costUsd: 0.5 }),
      tenant('B', { costUsd: 2 }),
      tenant('C', { firstTextP95Ms: null }),
    ]

    expect(sortTenants(rows, 'costUsd', 'desc').map((t) => t.name)).toEqual([
      'B',
      'A',
      'C',
    ])
    expect(
      sortTenants(rows, 'firstTextP95Ms', 'asc').map((t) => t.name),
    ).toEqual(['A', 'B', 'C'])
    expect(
      sortTenants(rows, 'firstTextP95Ms', 'desc').map((t) => t.name),
    ).toEqual(['A', 'B', 'C'])
    expect(sortTenants(rows, 'name', 'desc').map((t) => t.name)).toEqual([
      'C',
      'B',
      'A',
    ])
  })

  it('projects 30 day cost from the daily average', () => {
    expect(monthlyProjection(0.07, 7)).toBeCloseTo(0.3)
    expect(monthlyProjection(1, 0)).toBe(0)
  })

  it('describes the change against the previous period', () => {
    expect(changeBps(12, 10)).toBe(2000)
    expect(changeBps(5, 0)).toBeNull()
    expect(changeBps(5, undefined)).toBeNull()
    expect(changeLabel(2000, 7)).toBe('▲ 20% dari 7 hari sebelumnya')
    expect(changeLabel(-500, 7)).toBe('▼ 5% dari 7 hari sebelumnya')
    expect(changeLabel(null, 7)).toBe('Belum ada pembanding')
  })
})
