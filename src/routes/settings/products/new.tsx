import { createFileRoute } from '@tanstack/react-router'
import { ProductEditorPage } from '#/features/store-settings/products/product-editor-page'

export const Route = createFileRoute('/settings/products/new')({
  component: () => <ProductEditorPage productId="new" />,
})
