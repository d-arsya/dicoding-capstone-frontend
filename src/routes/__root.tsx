import { Outlet, createRootRoute } from '@tanstack/react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'

import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { MockModeNotice } from '#/components/layout/mock-mode-notice'
import { queryClient } from '#/lib/query/query-client'
import { HostContextProvider } from '#/app/host-context'

import '../styles.css'

export const Route = createRootRoute({
  component: RootComponent,
})

function RootComponent() {
  return (
    <QueryClientProvider client={queryClient}>
      <HostContextProvider>
        <MockModeNotice />
        <Outlet />
        <Toaster position="top-right" richColors closeButton />
        {import.meta.env.DEV && (
          <TanStackDevtools
            config={{ position: 'bottom-right' }}
            plugins={[
              {
                name: 'TanStack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        )}
      </HostContextProvider>
    </QueryClientProvider>
  )
}
