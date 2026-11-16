import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { TenantShell } from '#/features/tenant-auth/tenant-shell'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'

export const Route = createFileRoute('/inventory')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role === 'cashier') throw redirect({ to: '/app' })
    return result
  },
  component: InventoryLayout,
})

const links = [
  ['/inventory/purchases', 'Pembelian'],
  ['/inventory/warehouse', 'Gudang'],
  ['/inventory/expiry', 'Kedaluwarsa'],
  ['/inventory/restock', 'Restock'],
  ['/inventory/stock-opname', 'Stock Opname'],
] as const

function InventoryLayout() {
  const { host, session } = Route.useRouteContext()
  return (
    <TenantShell tenantName={host.tenant!.name} user={session.user}>
      <div className="py-5 sm:py-7">
        <nav
          aria-label="Navigasi inventori"
          className="mb-5 flex gap-2 overflow-x-auto pb-1"
        >
          {links.map(([to, label]) => (
            <InventoryLink key={to} to={to}>
              {label}
            </InventoryLink>
          ))}
          {session.user.role === 'admin' ? (
            <InventoryLink to="/inventory/recipes">Resep</InventoryLink>
          ) : null}
        </nav>
        <Outlet />
      </div>
    </TenantShell>
  )
}

function InventoryLink({
  to,
  children,
}: {
  to:
    | '/inventory/purchases'
    | '/inventory/warehouse'
    | '/inventory/expiry'
    | '/inventory/recipes'
    | '/inventory/restock'
    | '/inventory/stock-opname'
  children: string
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: false }}
      className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
      activeProps={{ className: 'border-primary bg-primary-soft text-primary' }}
    >
      {children}
    </Link>
  )
}
