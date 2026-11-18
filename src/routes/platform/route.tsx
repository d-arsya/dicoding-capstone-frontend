import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PlatformAdminShell } from '#/components/layout/platform-admin-shell'
import { PlatformLoginPage } from '#/features/platform-admin/platform-login-page'
import { usePlatformSession } from '#/hooks/use-platform'

export const Route = createFileRoute('/platform')({
  component: PlatformLayout,
})

function PlatformLayout() {
  const session = usePlatformSession()

  if (session.isPending) {
    return (
      <main className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        Memeriksa sesi Platform Admin…
      </main>
    )
  }
  if (!session.data) return <PlatformLoginPage />

  return (
    <PlatformAdminShell operator={session.data}>
      <Outlet />
    </PlatformAdminShell>
  )
}
