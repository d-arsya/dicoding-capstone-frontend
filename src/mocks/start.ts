import { mockConfig } from './config'

export async function startMockWorker(): Promise<void> {
  if (mockConfig.dataMode !== 'mock') {
    return
  }

  const { mockWorker } = await import('./browser')

  await mockWorker.start({
    onUnhandledFrame: 'bypass',
    quiet: true,
  })
}
