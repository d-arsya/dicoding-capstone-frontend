import { createFileRoute } from '@tanstack/react-router'
import { PurchaseDetailPage } from '#/features/inventory/purchases/purchase-detail-page'

interface PurchaseDetailSearch {
  /** Shows the "Purchase saved" toast on arrival. */
  saved?: true
}

export const Route = createFileRoute('/inventory/purchases/$purchaseId')({
  validateSearch: (search: Record<string, unknown>): PurchaseDetailSearch => ({
    saved: search.saved === true ? true : undefined,
  }),
  component: PurchaseDetailRouteComponent,
})

function PurchaseDetailRouteComponent() {
  const { purchaseId } = Route.useParams()
  const { saved } = Route.useSearch()
  return <PurchaseDetailPage purchaseId={purchaseId} saved={saved} />
}
