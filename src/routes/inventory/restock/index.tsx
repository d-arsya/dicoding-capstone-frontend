import { createFileRoute } from '@tanstack/react-router'
import { RestockPage } from '#/features/inventory/restock-page'

export const Route = createFileRoute('/inventory/restock/')({
  component: RestockPage,
})
