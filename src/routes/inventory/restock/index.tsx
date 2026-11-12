import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { RestockPage } from '#/features/inventory/restock/restock-page'

interface RestockSearch {
  /** `offline` shows the "model unavailable" state. */
  forecast?: 'offline'
}

export const Route = createFileRoute('/inventory/restock/')({
  validateSearch: (search: Record<string, unknown>): RestockSearch => ({
    forecast: search.forecast === 'offline' ? 'offline' : undefined,
  }),
  component: RestockRoute,
})

function RestockRoute() {
  const { forecast } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <RestockPage
      offline={forecast === 'offline'}
      onRetry={() =>
        void navigate({
          to: '/inventory/restock',
          search: { forecast: undefined },
        })
      }
    />
  )
}
