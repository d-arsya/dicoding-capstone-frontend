import { createFileRoute, redirect } from '@tanstack/react-router'
import { ProductsPage } from '#/features/store-settings/products/products-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings/products/')({
  validateSearch: (search: Record<string, unknown>) => ({
    page: typeof search.page === 'number' && search.page > 0 ? search.page : 1,
    search: typeof search.search === 'string' ? search.search : '',
    categoryId:
      typeof search.categoryId === 'string' ? search.categoryId : undefined,
  }),
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role !== 'admin') throw redirect({ to: '/app' })
  },
  component: ProductsPage,
})
