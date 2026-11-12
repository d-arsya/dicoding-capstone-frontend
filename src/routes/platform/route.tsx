import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PlatformAdminShell } from '#/components/layout/platform-admin-shell'

export const Route = createFileRoute('/platform')({
  component: PlatformLayout,
})

function PlatformLayout() {
  return (
    <PlatformAdminShell>
      <Outlet />
    </PlatformAdminShell>
  )
}
