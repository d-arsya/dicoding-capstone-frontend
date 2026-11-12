import { createFileRoute } from '@tanstack/react-router'
import { RecipeEditorPage } from '#/features/inventory/recipes/recipe-editor-page'

export const Route = createFileRoute('/inventory/recipes/$recipeId')({
  component: RecipeRoute,
})

function RecipeRoute() {
  const { recipeId } = Route.useParams()
  return <RecipeEditorPage recipeId={recipeId} />
}
