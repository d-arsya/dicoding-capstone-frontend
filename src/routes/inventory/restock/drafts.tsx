import { createFileRoute } from '@tanstack/react-router'
import { UnavailablePage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/restock/drafts')({
  component: () => (
    <UnavailablePage
      title="Draf restock"
      detail="Backend belum menyediakan penyimpanan draf restock."
    />
  ),
})
