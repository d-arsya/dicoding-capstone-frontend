import { createFileRoute } from '@tanstack/react-router'
import { RestockPage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/restock/')({
  component: RestockPage,
})
