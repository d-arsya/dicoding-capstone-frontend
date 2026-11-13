import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PlatformAdminShell } from '#/components/layout/platform-admin-shell'
import { PlatformLogin } from '#/features/platform-admin/platform-login'
import { useQuery } from '@tanstack/react-query'
import { getPlatformSession } from '#/lib/api/platform'

export const Route = createFileRoute('/platform')({
  component: PlatformLayout,
})

function PlatformLayout() {
  const session = useQuery({
    queryKey: ['platform-session'],
    queryFn: getPlatformSession,
    retry: false,
  })

  if (session.isPending) {
    return (
      <main className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        Memeriksa sesi Platform Admin…
      </main>
    )
  }
  if (!session.data) return <PlatformLogin />

  return (
    <PlatformAdminShell operator={session.data}>
      <Outlet />
    </PlatformAdminShell>
  )
}
