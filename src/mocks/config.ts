export type DataMode = 'mock' | 'api'
export type MockScenario = 'success' | 'empty' | 'error' | 'unauthorized'

const MOCK_SCENARIOS: ReadonlySet<MockScenario> = new Set([
  'success',
  'empty',
  'error',
  'unauthorized',
])

function getDataMode(): DataMode {
  const configuredMode = import.meta.env.VITE_DATA_MODE

  if (configuredMode === 'mock' || configuredMode === 'api') {
    return configuredMode
  }

  return import.meta.env.DEV ? 'mock' : 'api'
}

function getMockScenario(): MockScenario {
  const configuredScenario = import.meta.env.VITE_MOCK_SCENARIO as
    string | undefined

  if (
    configuredScenario &&
    MOCK_SCENARIOS.has(configuredScenario as MockScenario)
  ) {
    return configuredScenario as MockScenario
  }

  return 'success'
}

function getMockLatencyMs(): number {
  const configuredLatency = Number(import.meta.env.VITE_MOCK_LATENCY_MS)

  if (!Number.isFinite(configuredLatency)) {
    return 300
  }

  return Math.min(Math.max(Math.round(configuredLatency), 0), 10_000)
}

export const mockConfig = {
  dataMode: getDataMode(),
  scenario: getMockScenario(),
  latencyMs: getMockLatencyMs(),
} as const

export const isMockMode = mockConfig.dataMode === 'mock'
