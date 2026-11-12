import { createFileRoute } from '@tanstack/react-router'
import { StockOpnamePage } from '#/features/inventory/stock-opname/stock-opname-page'

export const Route = createFileRoute('/inventory/stock-opname/')({
  component: StockOpnamePage,
})
