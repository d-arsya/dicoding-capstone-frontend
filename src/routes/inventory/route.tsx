import { Outlet, createFileRoute } from '@tanstack/react-router'
import { OwnerShell } from '#/components/layout/owner-shell'

export const Route = createFileRoute('/inventory')({
  component: InventoryLayout,
})

function InventoryLayout() {
  return (
    <OwnerShell>
      <Outlet />
    </OwnerShell>
  )
}
