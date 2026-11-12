import { createFileRoute } from '@tanstack/react-router'
import { DashboardPage } from '#/features/owner-dashboard/overview/dashboard-page'

interface DashboardSearch {
  /** Omitted means "today". */
  period?: 'week' | 'month'
  /** Prototype switch for the "AI panels unavailable" state (Figma 5d). */
  forecast?: 'offline'
}

export const Route = createFileRoute('/dashboard/')({
  validateSearch: (search: Record<string, unknown>): DashboardSearch => ({
    period:
      search.period === 'week' || search.period === 'month'
        ? search.period
        : undefined,
    forecast: search.forecast === 'offline' ? 'offline' : undefined,
  }),
  component: DashboardRouteComponent,
})

function DashboardRouteComponent() {
  const { period, forecast } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <DashboardPage
      period={period ?? 'today'}
      forecastOffline={forecast === 'offline'}
      onPeriodChange={(next) =>
        void navigate({
          search: (previous) => ({
            ...previous,
            period: next === 'today' ? undefined : next,
          }),
        })
      }
      onRetryForecast={() =>
        void navigate({
          search: (previous) => ({ ...previous, forecast: undefined }),
        })
      }
    />
  )
}
