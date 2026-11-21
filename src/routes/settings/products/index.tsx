import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ProductsPage } from '#/features/store-settings/products/products-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings/products/')({
  validateSearch: z.object({
    page: z.number().positive().default(1).catch(1),
    search: z.string().default('').catch(''),
    categoryId: z.string().optional().catch(undefined),
  }),
  beforeLoad: async ({ context, location }) => {
    await requireTenantSession(context.queryClient, location.href, {
      roles: ['admin'],
    })
  },
  component: ProductsPage,
})
