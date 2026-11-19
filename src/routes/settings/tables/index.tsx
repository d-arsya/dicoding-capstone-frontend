import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { TablesPage } from '#/features/store-settings/tables/tables-page'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings/tables/')({
  validateSearch: z.object({
    page: z.number().positive().default(1).catch(1),
    search: z.string().default('').catch(''),
  }),
  beforeLoad: async ({ context, location }) => {
    await requireTenantSession(context.queryClient, location.href, {
      roles: ['admin'],
    })
  },
  component: TablesPage,
})
