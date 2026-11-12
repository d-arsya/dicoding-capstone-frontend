import { createFileRoute } from '@tanstack/react-router'
import { IngredientDetailPage } from '#/features/inventory/warehouse/ingredient-detail-page'

export const Route = createFileRoute('/inventory/warehouse/$ingredientId')({
  component: IngredientRoute,
})

function IngredientRoute() {
  const { ingredientId } = Route.useParams()
  return <IngredientDetailPage ingredientId={ingredientId} />
}
