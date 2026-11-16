import { createFileRoute } from '@tanstack/react-router'
import { PurchaseFormPage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/purchases/new')({
  component: PurchaseFormPage,
})
