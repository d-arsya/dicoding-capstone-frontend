import { createFileRoute } from '@tanstack/react-router'
import { RecipesPage } from '#/features/inventory/recipes/recipes-page'

export const Route = createFileRoute('/inventory/recipes/')({
  component: RecipesPage,
})
