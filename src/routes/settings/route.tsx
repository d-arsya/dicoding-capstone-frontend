import { Outlet, createFileRoute } from '@tanstack/react-router'
import { OwnerShell } from '#/components/layout/owner-shell'

export const Route = createFileRoute('/settings')({
  component: SettingsLayout,
})

function SettingsLayout() {
  return (
    <OwnerShell>
      <Outlet />
    </OwnerShell>
  )
}
