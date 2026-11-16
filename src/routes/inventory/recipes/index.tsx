import { createFileRoute, redirect } from '@tanstack/react-router'
import { RecipesPage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/recipes/')({
  beforeLoad: ({ context }) => {
    if (context.session.user.role !== 'admin')
      throw redirect({ to: '/inventory/warehouse' })
  },
  component: RecipesPage,
})
