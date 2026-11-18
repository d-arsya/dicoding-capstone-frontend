import { createFileRoute } from '@tanstack/react-router'
import { UnavailablePage } from '#/features/inventory/unavailable-page'

export const Route = createFileRoute('/inventory/restock/drafts')({
  component: RestockDraftsRoute,
})

function RestockDraftsRoute() {
  return (
    <UnavailablePage
      title="Draf restock"
      detail="Backend belum menyediakan penyimpanan draf restock."
    />
  )
}
