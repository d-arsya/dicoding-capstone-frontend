import type { ReactNode } from 'react'
import {
  Bell,
  ChevronDown,
  ClipboardList,
  Coffee,
  LayoutGrid,
  Menu,
  Settings,
} from 'lucide-react'
import { Avatar } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

interface PosShellProps {
  children: ReactNode
  title?: string
}

const navItems = [
  { label: 'POS', icon: LayoutGrid, active: true },
  { label: 'Pesanan', icon: ClipboardList, active: false },
  { label: 'Menu', icon: Coffee, active: false },
  { label: 'Pengaturan', icon: Settings, active: false },
]

function PosShell({ children, title = 'Katalog POS' }: PosShellProps) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-background shadow-[var(--shadow-soft)]">
      <header className="flex h-16 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Buka navigasi"
          className="lg:hidden"
        >
          <Menu aria-hidden="true" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold">{title}</p>
          <p className="text-[11px] text-muted-foreground">
            Banyu Bening · komponen presentasional
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Notifikasi"
        >
          <Bell aria-hidden="true" />
        </Button>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full p-1.5 hover:bg-muted"
        >
          <Avatar name="Rina Andini" className="size-8" />
          <span className="hidden text-left sm:block">
            <span className="block text-[12px] font-semibold">Rina A.</span>
            <span className="block text-[10px] text-muted-foreground">
              Kasir
            </span>
          </span>
          <ChevronDown aria-hidden="true" className="hidden size-4 sm:block" />
        </button>
      </header>
      <div className="flex min-h-[420px]">
        <aside className="hidden w-48 shrink-0 border-r border-border bg-card p-3 lg:block">
          <nav aria-label="Navigasi contoh" className="space-y-1">
            {navItems.map(({ label, icon: Icon, active }) => (
              <button
                key={label}
                type="button"
                className={cn(
                  'flex h-10 w-full items-center gap-3 rounded-[var(--radius-md)] px-3 text-[12px] font-semibold',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </button>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 flex-1 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  )
}

export { PosShell }
export type { PosShellProps }
