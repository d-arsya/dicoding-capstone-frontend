import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { cn } from '#/lib/utils'
import type { ReportSearch, ShiftReportSearch } from '../reporting-search'

type PanelProps = {
  title: string
  meta?: string | undefined
  className?: string | undefined
  children: ReactNode
}

export function Panel({ title, meta, className, children }: PanelProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

type ValueRowProps = {
  label: string
  note?: string | undefined
  value: string
  strong?: boolean | undefined
  tone?: 'warning' | 'danger' | undefined
}

export function ValueRow({
  label,
  note,
  value,
  strong = false,
  tone,
}: ValueRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-3 last:border-0 last:pb-0">
      <div>
        <p className={cn('text-sm', strong && 'font-bold')}>{label}</p>
        {note ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
        ) : null}
      </div>
      <p
        className={cn(
          'shrink-0 text-right text-sm font-semibold',
          strong && 'text-lg font-bold',
          tone === 'warning' && 'text-warning-foreground',
          tone === 'danger' && 'text-destructive',
        )}
      >
        {value}
      </p>
    </div>
  )
}

type MiniMetricProps = {
  label: string
  value: string
  note: string
  danger?: boolean | undefined
}

export function MiniMetric({
  label,
  value,
  note,
  danger = false,
}: MiniMetricProps) {
  return (
    <div className="rounded-2xl bg-muted p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-sm font-bold', danger && 'text-destructive')}>
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}

type ReportLinkProps = {
  to:
    | '/dashboard'
    | '/dashboard/finance'
    | '/dashboard/shifts'
    | '/assistant'
    | '/inventory/purchases'
    | '/inventory/stock-opname'
    | '/inventory/warehouse'
    | '/inventory/expiry'
    | '/inventory/restock'
  search?: ReportSearch | ShiftReportSearch | undefined
  children: ReactNode
}

export function ReportLink({ to, search, children }: ReportLinkProps) {
  return (
    <Link
      to={to}
      search={search ?? {}}
      className="text-sm font-semibold text-primary hover:underline"
    >
      {children}
    </Link>
  )
}

/** One-line empty note inside a panel; a full `FeedbackState` would dwarf it. */
export function PanelEmpty({ text }: { text: string }) {
  return <p className="py-3 text-sm text-muted-foreground">{text}</p>
}

type MetricCardProps = {
  label: string
  value: string
  note: string
  icon: ReactNode
}

export function MetricCard({ label, value, note, icon }: MetricCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary [&_svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{note}</p>
        </div>
      </CardContent>
    </Card>
  )
}
