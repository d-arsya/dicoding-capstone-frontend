import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { PurchaseDetailPage } from '#/features/inventory/purchase-detail-page'

const purchaseDetailSearchSchema = z.object({
  /** Shows the "Purchase saved" toast on arrival. */
  saved: z.literal(true).optional().catch(undefined),
})

export const Route = createFileRoute('/inventory/purchases/$purchaseId')({
  validateSearch: purchaseDetailSearchSchema,
  component: PurchaseDetailRouteComponent,
})

function PurchaseDetailRouteComponent() {
  const { purchaseId } = Route.useParams()
  const { saved } = Route.useSearch()
  return <PurchaseDetailPage purchaseId={purchaseId} saved={saved} />
}
