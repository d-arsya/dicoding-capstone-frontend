import { createFileRoute } from '@tanstack/react-router'
import { PurchaseFormPage } from '#/features/inventory/purchase-form-page'

export const Route = createFileRoute('/inventory/purchases/new')({
  component: PurchaseFormPage,
})
