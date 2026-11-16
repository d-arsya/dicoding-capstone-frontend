import { createFileRoute } from '@tanstack/react-router'
import { UnavailablePage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/stock-opname/')({
  component: () => <UnavailablePage title="Stock Opname" />,
})
