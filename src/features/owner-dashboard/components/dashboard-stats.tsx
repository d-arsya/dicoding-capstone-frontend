import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'
import { DashboardCard } from './dashboard-card'

export type NoteTone = 'positive' | 'muted'

export interface StatFigure {
  id: string
  label: string
  value: string
  note: string
  noteTone?: NoteTone
}

function noteClassName(tone: NoteTone | undefined, size: string) {
  return cn(
    size,
    tone === 'positive'
      ? 'font-semibold text-success-foreground'
      : 'text-muted-foreground',
  )
}

function StatCard({ label, value, note, noteTone }: StatFigure) {
  return (
    <DashboardCard className="gap-1 px-[22px] py-5">
      <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
      <p className="text-[28px] leading-[1.2] font-bold">{value}</p>
      <p className={noteClassName(noteTone, 'text-[12px]')}>{note}</p>
    </DashboardCard>
  )
}

/** Phone density of {@link StatCard}. */
function MiniStat({ label, value, note, noteTone }: StatFigure) {
  return (
    <DashboardCard className="gap-0.5 rounded-[var(--radius-xl)] px-4 py-3.5">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="text-[17px] font-bold">{value}</p>
      <p className={noteClassName(noteTone, 'text-[11px]')}>{note}</p>
    </DashboardCard>
  )
}

function StatsGrid({ stats }: { stats: readonly StatFigure[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <StatCard key={stat.id} {...stat} />
      ))}
    </div>
  )
}

interface KeyValueRowProps {
  label: ReactNode
  value: ReactNode
  /** Regular instead of semibold value, as in the "Losses" panel. */
  plainValue?: boolean
  className?: string
}

function KeyValueRow({
  label,
  value,
  plainValue = false,
  className,
}: KeyValueRowProps) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 text-[13px] whitespace-nowrap',
        className,
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span className={plainValue ? undefined : 'font-semibold'}>{value}</span>
    </div>
  )
}

export interface RankedItem {
  name: string
  sold: number
}

function RankedItems({ items }: { items: readonly RankedItem[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {items.map((item, index) => (
        <li key={item.name} className="flex items-center gap-2.5">
          <span
            className={cn(
              'flex size-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-secondary-foreground',
              index === 0 ? 'bg-secondary' : 'bg-muted',
            )}
          >
            {index + 1}
          </span>
          <span className="text-[13px] font-semibold whitespace-nowrap">
            {item.name}
          </span>
          <span className="text-[13px] text-muted-foreground">
            {item.sold} sold
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Underlined text action used for "Open Warehouse" style panel links. */
function TextAction({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="w-fit text-[13px] font-semibold underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
    >
      {children}
    </button>
  )
}

export { KeyValueRow, MiniStat, RankedItems, StatCard, StatsGrid, TextAction }
