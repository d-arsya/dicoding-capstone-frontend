import { createFileRoute } from '@tanstack/react-router'
import { WarehousePage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/warehouse/')({
  component: WarehousePage,
})
