import { createFileRoute } from '@tanstack/react-router'
import { StockOpnamePage } from '#/features/inventory/stock-opname-api-pages'

export const Route = createFileRoute('/inventory/stock-opname/')({
  component: StockOpnamePage,
})
