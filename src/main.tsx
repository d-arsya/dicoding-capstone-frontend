import ReactDOM from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { I18nProvider } from './app/i18n/provider'
import { startMockWorker } from './mocks/start'
import { getRouter } from './router'

const router = getRouter()

const rootElement = document.getElementById('app')!

async function bootstrap() {
  await startMockWorker()

  if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement)
    root.render(
      <I18nProvider>
        <RouterProvider router={router} />
      </I18nProvider>,
    )
  }
}

void bootstrap()
