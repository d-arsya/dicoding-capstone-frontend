import { createFileRoute } from '@tanstack/react-router'
import { PurchasesPage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/purchases/')({
  component: PurchasesPage,
})
