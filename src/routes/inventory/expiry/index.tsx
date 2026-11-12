import { createFileRoute } from '@tanstack/react-router'
import { ExpiryPage } from '#/features/inventory/expiry/expiry-page'

export const Route = createFileRoute('/inventory/expiry/')({
  component: ExpiryPage,
})
