import { createFileRoute } from '@tanstack/react-router'
import { UnavailablePage } from '#/features/inventory/api-pages'

export const Route = createFileRoute('/inventory/stock-opname/$opnameId')({
  component: SheetRoute,
})

function SheetRoute() {
  return (
    <UnavailablePage
      title="Detail Stock Opname"
      detail="Sheet dan riwayat stock opname belum tersedia pada backend."
    />
  )
}
