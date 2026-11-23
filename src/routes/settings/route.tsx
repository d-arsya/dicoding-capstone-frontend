import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/settings')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
      { roles: ['owner', 'admin'] },
    )
    return result
  },
  component: SettingsLayout,
})

function SettingsLayout() {
  const { host, session } = Route.useRouteContext()
  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <nav
        aria-label="Navigasi pengaturan"
        className="mb-4 flex gap-2 overflow-x-auto pb-1"
      >
        <SettingsLink to="/settings/restaurant">Restoran</SettingsLink>
        <SettingsLink to="/settings/info">Info restoran</SettingsLink>
        <SettingsLink to="/settings/tax">Pajak</SettingsLink>
        {session.user.role === 'admin' ? (
          <>
            <SettingsLink to="/settings/products">Menu</SettingsLink>
            <SettingsLink to="/settings/tables">Meja</SettingsLink>
          </>
        ) : null}
      </nav>
      <Outlet />
    </TenantShell>
  )
}

function SettingsLink({
  to,
  children,
}: {
  to:
    | '/settings/restaurant'
    | '/settings/info'
    | '/settings/tax'
    | '/settings/products'
    | '/settings/tables'
  children: string
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: false }}
      className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-[12px] font-semibold text-muted-foreground hover:text-foreground"
      activeProps={{ className: 'border-primary bg-primary-soft text-primary' }}
    >
      {children}
    </Link>
  )
}
