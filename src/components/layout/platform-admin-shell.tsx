import { useState } from 'react'
import type { ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Link, useLocation } from '@tanstack/react-router'
import { Info, LogOut, Menu, Store, X } from 'lucide-react'
import { Avatar } from '#/components/ui/avatar'
import { cn } from '#/lib/utils'
import type { PlatformOperator } from '#/lib/api/platform'
import { logoutPlatform } from '#/lib/api/platform'
import { useMutation, useQueryClient } from '@tanstack/react-query'

interface PlatformAdminShellProps {
  children: ReactNode
  operator: PlatformOperator
}

interface NavItem {
  label: string
  href: string
  icon: typeof Store
}

const navItems: readonly NavItem[] = [
  { label: 'Tenants', href: '/platform/tenants', icon: Store },
]

interface SidebarNavContentProps {
  currentPath: string
  onNavigate?: () => void
  showCloseButton?: boolean
  onClose?: () => void
  operator: PlatformOperator
  onLogout: () => void
  loggingOut: boolean
}

function SidebarNavContent({
  currentPath,
  onNavigate,
  showCloseButton = false,
  onClose,
  operator,
  onLogout,
  loggingOut,
}: SidebarNavContentProps) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between pb-6 pt-2">
          <div className="flex items-center gap-3 px-2">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-primary shadow-sm">
              <Store className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold tracking-wider text-white">
                BANYU BENING
              </p>
              <p className="text-[10px] font-semibold tracking-wider text-white/60">
                PLATFORM CONSOLE
              </p>
            </div>
          </div>

          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup navigasi"
              className="flex size-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" />
            </button>
          )}
        </div>

        {/* Section Label */}
        <p className="px-3 py-2 text-[10px] font-bold tracking-widest text-white/45">
          PLATFORM
        </p>

        {/* Navigation Items */}
        <nav className="flex flex-col gap-1.5" aria-label="Platform Admin">
          {navItems.map((item) => {
            const isActive =
              currentPath === item.href ||
              (item.href === '/platform/tenants' &&
                (currentPath === '/platform' ||
                  currentPath.startsWith('/platform/tenants')))
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onNavigate}
                className={cn(
                  'relative flex h-11 items-center gap-3 rounded-(--radius-lg) px-3 text-[14px] font-medium transition-colors',
                  isActive
                    ? 'bg-white/10 font-semibold text-white'
                    : 'text-white/70 hover:bg-white/5 hover:text-white',
                )}
              >
                {isActive && (
                  <span className="absolute left-0 top-3 h-5 w-1 rounded-r bg-secondary" />
                )}
                <Icon
                  className={cn(
                    'size-4.5',
                    isActive ? 'text-secondary' : 'text-white/60',
                  )}
                />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Footer Area */}
      <div>
        {/* Isolation Note */}
        <div className="mb-4 rounded-(--radius-lg) bg-white/6 p-3 text-white/70">
          <div className="mb-1 flex items-center gap-1.5 text-white/90">
            <Info className="size-3.5 text-secondary" />
            <span className="text-[11px] font-semibold tracking-wide">
              Data Isolation
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-white/60">
            Platform admins manage tenants only. Orders, sales and customers
            stay inside each tenant.
          </p>
        </div>

        {/* Current Admin User */}
        <div className="flex items-center gap-3 border-t border-white/10 px-2 pt-4">
          <Avatar
            name={operator.email}
            className="size-9 border border-white/20"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-white">
              {operator.email}
            </p>
            <p className="truncate text-[11px] text-white/60">
              Platform Admin tunggal
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            title="Keluar"
            aria-label="Keluar"
            className="rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function PlatformAdminShell({
  children,
  operator,
}: PlatformAdminShellProps) {
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const queryClient = useQueryClient()
  const logout = useMutation({
    mutationFn: logoutPlatform,
    onSuccess: () => {
      queryClient.clear()
      window.location.replace('/platform')
    },
  })

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Top Header (< lg) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Buka menu navigasi"
            className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted"
          >
            <Menu className="size-5" />
          </button>

          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-md bg-secondary text-primary font-bold shadow-xs">
              <Store className="size-4" />
            </div>
            <div className="leading-tight">
              <span className="block text-[12px] font-bold tracking-wider text-foreground">
                BANYU BENING
              </span>
              <span className="block text-[9px] font-semibold tracking-wider text-muted-foreground">
                PLATFORM CONSOLE
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Avatar
            name={operator.email}
            className="size-8 border border-border"
          />
        </div>
      </header>

      {/* Mobile Slide-over Drawer (< lg) */}
      <Dialog.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-primary/60 backdrop-blur-xs transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex items-stretch justify-start">
            <Dialog.Popup className="relative flex h-full w-72 max-w-[85vw] flex-col bg-primary p-4 text-white shadow-2xl outline-none transition-transform duration-250 data-ending-style:-translate-x-full data-starting-style:-translate-x-full">
              <SidebarNavContent
                currentPath={location.pathname}
                operator={operator}
                onLogout={() => logout.mutate()}
                loggingOut={logout.isPending}
                onNavigate={() => setMobileNavOpen(false)}
                showCloseButton={true}
                onClose={() => setMobileNavOpen(false)}
              />
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Main Layout Container */}
      <div className="flex p-3 sm:p-5">
        {/* Desktop Sidebar (>= lg) */}
        <aside className="sticky top-5 hidden h-[calc(100vh-2.5rem)] w-64 shrink-0 flex-col rounded-3xl bg-primary p-4 text-white shadow-md lg:flex">
          <SidebarNavContent
            currentPath={location.pathname}
            operator={operator}
            onLogout={() => logout.mutate()}
            loggingOut={logout.isPending}
          />
        </aside>

        {/* Content Viewport */}
        <main className="flex-1 overflow-x-hidden px-1 sm:px-3 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  )
}
