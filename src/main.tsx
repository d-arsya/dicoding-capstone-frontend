import ReactDOM from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { installTenantSessionRefresh } from './lib/api/tenant'
import { startMockWorker } from './mocks/start'
import { getRouter } from './router'

installTenantSessionRefresh()
const router = getRouter()

const rootElement = document.getElementById('app')!

async function bootstrap() {
  await startMockWorker()

  if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement)
    root.render(<RouterProvider router={router} />)
  }
}

void bootstrap()
