import { createFileRoute, redirect } from '@tanstack/react-router'
import { TablesPage } from '#/features/store-settings/tables/tables-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings/tables/')({
  validateSearch: (search: Record<string, unknown>) => ({
    page: typeof search.page === 'number' && search.page > 0 ? search.page : 1,
    search: typeof search.search === 'string' ? search.search : '',
  }),
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role !== 'admin') throw redirect({ to: '/app' })
  },
  component: TablesPage,
})
