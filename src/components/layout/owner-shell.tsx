import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { Avatar } from '#/components/ui/avatar'
import { Drawer } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import bellDarkIcon from './assets/bell-dark.svg'
import bellLightIcon from './assets/bell-light.svg'
import brandMark16 from './assets/brand-mark-16.svg'
import brandMark18 from './assets/brand-mark-18.svg'
import menuIcon from './assets/menu.svg'

/*
 * Prototype constants. The clock, owner and unread count are hardcoded to match
 * the Figma frames; they become session / realtime data once the API exists.
 */
const BRAND = { name: 'BANYU BENING', tagline: 'Resto' }
const CLOCK = {
  dateLabel: 'Monday, 9 November',
  time: '19:42',
  phoneStatus: 'Live · Mon 9 Nov, 20:30',
}
const OWNER = { name: 'Rina A.', role: 'Owner' }
const UNREAD_COUNT = 1

const navGroups = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Finance detail', to: '/dashboard/finance' },
    ],
  },
  {
    label: 'Store settings',
    items: [
      { label: 'Store & tax', to: '/settings/tax' },
      { label: 'Products', to: '/settings/products' },
      { label: 'Tables', to: '/settings/tables' },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { label: 'Purchases', to: '/inventory/purchases' },
      { label: 'Warehouse', to: '/inventory/warehouse' },
      { label: 'EXP check', to: '/inventory/expiry' },
      { label: 'Recipes', to: '/inventory/recipes' },
      { label: 'Restock', to: '/inventory/restock' },
      { label: 'Stock Opname', to: '/inventory/stock-opname' },
    ],
  },
] as const

/** `/dashboard` is a prefix of `/dashboard/finance`, so it only matches exactly. */
function isActive(pathname: string, to: string) {
  return to === '/dashboard'
    ? pathname === to || pathname === `${to}/`
    : pathname === to || pathname.startsWith(`${to}/`)
}

const phoneTitles = [
  { prefix: '/dashboard/finance', title: 'Finance detail' },
  { prefix: '/settings/tax', title: 'Store & tax' },
  { prefix: '/settings/products', title: 'Products' },
  { prefix: '/settings/tables', title: 'Tables' },
  { prefix: '/inventory/purchases', title: 'Purchases' },
  { prefix: '/inventory/warehouse', title: 'Warehouse' },
  { prefix: '/inventory/expiry', title: 'EXP check' },
  { prefix: '/inventory/recipes', title: 'Recipes' },
  { prefix: '/inventory/restock', title: 'Restock' },
  { prefix: '/inventory/stock-opname', title: 'Stock Opname' },
] as const

interface NavGroupProps {
  group: (typeof navGroups)[number]
  pathname: string
  onNavigate: () => void
}

/** A collapsible module section; opens by default when it holds the current page. */
function NavGroup({ group, pathname, onNavigate }: NavGroupProps) {
  const hasActive = group.items.some((item) => isActive(pathname, item.to))
  const [open, setOpen] = useState(hasActive)
  const listId = `nav-${group.label.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-[var(--radius-lg)] px-4 py-2.5 text-left text-[14px] font-bold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
      >
        <span className="flex-1">{group.label}</span>
        {hasActive && !open ? (
          <span
            aria-label="Contains the current page"
            className="size-2 rounded-full bg-primary"
          />
        ) : null}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>
      <div
        id={listId}
        hidden={!open}
        className="ml-4 flex flex-col gap-0.5 border-l border-border pl-2"
      >
        {group.items.map((item) => {
          const active = isActive(pathname, item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'relative flex items-center rounded-[var(--radius-lg)] px-3 py-2 text-[14px] outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25',
                active
                  ? 'bg-muted font-bold'
                  : 'font-medium text-muted-foreground',
              )}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 -left-[9px] w-1 rounded-full bg-primary"
                />
              ) : null}
              {item.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

interface OwnerShellProps {
  children: ReactNode
}

function OwnerShell({ children }: OwnerShellProps) {
  const [navOpen, setNavOpen] = useState(false)
  const { pathname } = useLocation()
  const phoneTitle =
    phoneTitles.find((entry) => pathname.startsWith(entry.prefix))?.title ??
    'Dashboard'
  const isSettings =
    pathname.startsWith('/settings') || pathname.startsWith('/inventory')

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Desktop / tablet header */}
      <header className="hidden h-[68px] items-center justify-between px-5 py-3 lg:flex">
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setNavOpen(true)}
            className="flex size-10 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
          >
            <img src={menuIcon} alt="" width={20} height={20} />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary">
              <img src={brandMark18} alt="" width={18} height={18} />
            </span>
            <div className="flex flex-col gap-px">
              <p className="text-[15px] leading-[1.1] font-bold tracking-[1.5px]">
                {BRAND.name}
              </p>
              <p className="text-[11px] leading-[1.2] text-muted-foreground">
                {BRAND.tagline}
              </p>
            </div>
          </div>
          <p className="pl-4 text-[13px] font-semibold">
            {CLOCK.dateLabel}{' '}
            <span className="font-normal text-muted-foreground">
              · {CLOCK.time}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-full border border-border bg-card py-[5px] pr-[17px] pl-[5px]">
            <Avatar name={OWNER.name} className="size-8 text-[12px]" />
            <div className="flex flex-col leading-[1.3]">
              <p className="text-[13px] font-semibold">{OWNER.name}</p>
              <p className="text-[11px] text-muted-foreground">{OWNER.role}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label={`Notifications, ${UNREAD_COUNT} unread`}
            className="relative flex size-[42px] items-center justify-center rounded-full border border-primary bg-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
          >
            <img src={bellLightIcon} alt="" width={20} height={20} />
            <span className="absolute -top-[5px] -right-[5px] flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-destructive px-[7px] text-[11px] font-bold text-primary-foreground">
              {UNREAD_COUNT}
            </span>
          </button>
        </div>
      </header>

      {/* Phone header */}
      <header className="flex h-16 items-center gap-2.5 px-4 lg:hidden">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary">
          <img src={brandMark16} alt="" width={16} height={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold">{phoneTitle}</p>
          {isSettings ? (
            <p className="text-[11px] text-muted-foreground">Settings</p>
          ) : (
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-success-foreground">
              <span className="size-1.5 rounded-full bg-success" />
              {CLOCK.phoneStatus}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="Notifications"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
        >
          <img src={bellDarkIcon} alt="" width={20} height={20} />
        </button>
        <Avatar name={OWNER.name} className="size-9 text-[12px]" />
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <Drawer open={navOpen} onOpenChange={setNavOpen} title="Menu" side="left">
        <nav aria-label="Owner" className="flex flex-col gap-1">
          {navGroups.map((group) => (
            <NavGroup
              key={group.label}
              group={group}
              pathname={pathname}
              onNavigate={() => setNavOpen(false)}
            />
          ))}
        </nav>
      </Drawer>
    </div>
  )
}

export { OwnerShell }
