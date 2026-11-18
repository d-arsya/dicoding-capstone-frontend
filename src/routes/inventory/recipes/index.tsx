import { createFileRoute } from '@tanstack/react-router'
import { RecipesPage } from '#/features/inventory/recipes-page'
import { requireRole } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/inventory/recipes/')({
  beforeLoad: ({ context }) => {
    requireRole(context.session, ['admin'], '/inventory/warehouse')
  },
  component: RecipesPage,
})
