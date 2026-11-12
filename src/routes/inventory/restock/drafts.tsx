import { createFileRoute } from '@tanstack/react-router'
import { DraftsPage } from '#/features/inventory/restock/drafts-page'

export const Route = createFileRoute('/inventory/restock/drafts')({
  component: DraftsPage,
})
