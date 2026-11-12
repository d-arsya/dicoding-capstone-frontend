import { createFileRoute } from '@tanstack/react-router'
import { WarehousePage } from '#/features/inventory/warehouse/warehouse-page'

export const Route = createFileRoute('/inventory/warehouse/')({
  component: WarehousePage,
})
