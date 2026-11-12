import { createFileRoute } from '@tanstack/react-router'
import { ProductEditorPage } from '#/features/store-settings/products/product-editor-page'

export const Route = createFileRoute('/settings/products/$productId')({
  component: ProductEditorRouteComponent,
})

function ProductEditorRouteComponent() {
  const { productId } = Route.useParams()
  return <ProductEditorPage productId={productId} />
}
