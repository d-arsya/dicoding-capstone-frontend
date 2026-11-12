import { createFileRoute } from '@tanstack/react-router'
import { SheetPage } from '#/features/inventory/stock-opname/sheet-page'

export const Route = createFileRoute('/inventory/stock-opname/$opnameId')({
  component: SheetRoute,
})

function SheetRoute() {
  const { opnameId } = Route.useParams()
  return <SheetPage opnameId={opnameId} />
}
