import { useState } from 'react'
import type { ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import {
  BarChart3,
  ClipboardList,
  Boxes,
  Home,
  LogOut,
  Menu,
  Settings,
  Store,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Avatar } from '#/components/ui/avatar'
import { logoutTenant } from '#/lib/api/tenant'
import type { TenantUser } from '#/lib/api/tenant'
import { cn } from '#/lib/utils'
import { apiErrorMessage } from '#/lib/api/errors'

const roleLabels = {
  owner: 'Owner',
  admin: 'Admin',
  cashier: 'Kasir',
} as const

interface TenantNavItem {
  label: string
  href:
    | '/app'
    | '/dashboard'
    | '/cashier'
    | '/inventory/purchases'
    | '/staff'
    | '/settings/restaurant'
  icon: typeof Home
}

interface TenantSidebarContentProps {
  tenantName: string
  user: TenantUser
  items: readonly TenantNavItem[]
  currentPath: string
  onNavigate?: () => void
  showCloseButton?: boolean
  onClose?: () => void
  onLogout: () => void
  loggingOut: boolean
}

function TenantSidebarContent({
  tenantName,
  user,
  items,
  currentPath,
  onNavigate,
  showCloseButton = false,
  onClose,
  onLogout,
  loggingOut,
}: TenantSidebarContentProps) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-6 pt-2">
          <div className="flex min-w-0 items-center gap-3 px-2">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-primary shadow-sm">
              <Store aria-hidden="true" className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold tracking-wider text-foreground">
                TUMBASS
              </p>
              <p className="truncate text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {tenantName}
              </p>
            </div>
          </div>

          {showCloseButton ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup navigasi"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          ) : null}
        </div>

        <p className="px-3 py-2 text-[10px] font-bold tracking-widest text-muted-foreground">
          TENANT
        </p>

        <nav className="flex flex-col gap-1.5" aria-label="Navigasi tenant">
          {items.map((item) => {
            const isActive =
              currentPath === item.href ||
              (item.href === '/dashboard' &&
                currentPath.startsWith('/dashboard')) ||
              (item.href === '/inventory/purchases' &&
                currentPath.startsWith('/inventory')) ||
              (item.href === '/settings/restaurant' &&
                currentPath.startsWith('/settings'))
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onNavigate}
                className={cn(
                  'relative flex h-11 items-center gap-3 rounded-(--radius-lg) px-3 text-[14px] font-medium transition-colors',
                  isActive
                    ? 'bg-primary/8 font-semibold text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {isActive ? (
                  <span className="absolute left-0 top-3 h-5 w-1 rounded-r bg-secondary" />
                ) : null}
                <Icon
                  aria-hidden="true"
                  className={cn(
                    'size-4.5',
                    isActive ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3 border-t border-border px-2 pt-4">
        <Avatar
          name={user.displayName}
          className="size-9 border border-border"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">
            {user.displayName}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {roleLabels[user.role]}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          title="Keluar"
          aria-label="Keluar"
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function TenantShell({
  tenantName,
  user,
  children,
}: {
  tenantName: string
  user: TenantUser
  children: ReactNode
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const queryClient = useQueryClient()
  const location = useLocation()
  const canManageStaff = user.role === 'owner' || user.role === 'admin'
  const logout = useMutation({
    mutationFn: logoutTenant,
    onSuccess: () => {
      queryClient.clear()
      window.location.replace('/login')
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, 'Tidak dapat keluar. Silakan coba lagi.'),
      )
    },
  })
  const items: readonly TenantNavItem[] = [
    ...(user.role === 'owner'
      ? ([{ href: '/dashboard', label: 'Dashboard', icon: BarChart3 }] as const)
      : ([{ href: '/app', label: 'Beranda', icon: Home }] as const)),
    ...(user.role === 'cashier'
      ? ([{ href: '/cashier', label: 'Pesanan', icon: ClipboardList }] as const)
      : []),
    ...(canManageStaff
      ? ([
          {
            href: '/inventory/purchases',
            label: 'Inventori',
            icon: Boxes,
          },
        ] as const)
      : []),
    ...(canManageStaff
      ? ([{ href: '/staff', label: 'Kelola staf', icon: Users }] as const)
      : []),
    ...(canManageStaff
      ? ([
          {
            href: '/settings/restaurant',
            label: 'Pengaturan',
            icon: Settings,
          },
        ] as const)
      : []),
  ]
  const triggerLogout = () => logout.mutate()

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-sm lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Buka menu navigasi"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted"
          >
            <Menu className="size-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-primary shadow-xs">
              <Store aria-hidden="true" className="size-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block text-[12px] font-bold tracking-wider text-foreground">
                TUMBASS
              </span>
              <span className="block truncate text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
                {tenantName}
              </span>
            </div>
          </div>
        </div>

        <Avatar
          name={user.displayName}
          className="size-8 shrink-0 border border-border"
        />
      </header>

      <Dialog.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-primary/60 backdrop-blur-xs transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex items-stretch justify-start">
            <Dialog.Popup className="relative flex h-full w-72 max-w-[85vw] flex-col bg-card p-4 text-foreground shadow-2xl outline-none transition-transform duration-250 data-ending-style:-translate-x-full data-starting-style:-translate-x-full">
              <TenantSidebarContent
                tenantName={tenantName}
                user={user}
                items={items}
                currentPath={location.pathname}
                onLogout={triggerLogout}
                loggingOut={logout.isPending}
                onNavigate={() => setMobileNavOpen(false)}
                showCloseButton={true}
                onClose={() => setMobileNavOpen(false)}
              />
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex p-3 sm:p-5">
        <aside className="sticky top-5 hidden h-[calc(100vh-2.5rem)] w-64 shrink-0 flex-col rounded-3xl border border-border bg-card p-4 text-foreground shadow-md lg:flex">
          <TenantSidebarContent
            tenantName={tenantName}
            user={user}
            items={items}
            currentPath={location.pathname}
            onLogout={triggerLogout}
            loggingOut={logout.isPending}
          />
        </aside>

        <main className="min-w-0 flex-1 overflow-x-hidden px-1 sm:px-3 lg:px-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  )
}

export { roleLabels }
