import { createFileRoute } from '@tanstack/react-router'
import { ExpiryPage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/expiry/')({
  component: ExpiryPage,
})
