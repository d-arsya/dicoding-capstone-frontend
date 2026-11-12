import { createFileRoute } from '@tanstack/react-router'
import { PurchasesPage } from '#/features/inventory/purchases/purchases-page'

export const Route = createFileRoute('/inventory/purchases/')({
  component: PurchasesPage,
})
