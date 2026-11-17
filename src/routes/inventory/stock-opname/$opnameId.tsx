import { createFileRoute } from '@tanstack/react-router'
import { StockOpnameDetailPage } from '#/features/inventory/stock-opname-api-pages'

export const Route = createFileRoute('/inventory/stock-opname/$opnameId')({
  component: SheetRoute,
})

function SheetRoute() {
  const { opnameId } = Route.useParams()
  return <StockOpnameDetailPage id={opnameId} />
}
