import { createFileRoute } from '@tanstack/react-router'
import { RecipeEditorPage } from '#/features/inventory/recipe-editor-page'
import { requireRole } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/inventory/recipes/$recipeId')({
  beforeLoad: ({ context }) => {
    requireRole(context.session, ['admin'], '/inventory/warehouse')
  },
  component: RecipeRoute,
})

function RecipeRoute() {
  const { recipeId } = Route.useParams()
  return <RecipeEditorPage recipeId={recipeId} />
}
