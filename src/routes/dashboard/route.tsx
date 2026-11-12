import { Outlet, createFileRoute } from '@tanstack/react-router'
import { OwnerShell } from '#/components/layout/owner-shell'

export const Route = createFileRoute('/dashboard')({
  component: DashboardLayout,
})

function DashboardLayout() {
  return (
    <OwnerShell>
      <Outlet />
    </OwnerShell>
  )
}
