import { createFileRoute } from '@tanstack/react-router'
import { ProductsPage } from '#/features/store-settings/products/products-page'

export const Route = createFileRoute('/settings/products/')({
  component: ProductsPage,
})
