import { createFileRoute, redirect } from '@tanstack/react-router'
import { RecipeEditorPage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/recipes/$recipeId')({
  beforeLoad: ({ context }) => {
    if (context.session.user.role !== 'admin')
      throw redirect({ to: '/inventory/warehouse' })
  },
  component: RecipeRoute,
})

function RecipeRoute() {
  const { recipeId } = Route.useParams()
  return <RecipeEditorPage recipeId={recipeId} />
}
