import type { ComponentProps, ReactNode } from 'react'
import { Card } from '#/components/ui/card'
import { cn } from '#/lib/utils'

function DashboardCard({ className, ...props }: ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        'border-0 shadow-[0_8px_12px_rgb(34_46_80/0.06)]',
        className,
      )}
      {...props}
    />
  )
}

interface DashboardPanelProps extends Omit<
  ComponentProps<typeof Card>,
  'title'
> {
  title: string
  meta?: ReactNode
  /** Phone density: smaller title and padding. */
  compact?: boolean
}

function DashboardPanel({
  title,
  meta,
  compact = false,
  className,
  children,
  ...props
}: DashboardPanelProps) {
  return (
    <DashboardCard
      className={cn(
        compact ? 'gap-2.5 px-[18px] py-4' : 'gap-3 px-6 py-5',
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2
          className={cn(
            'font-semibold',
            compact ? 'text-[15px]' : 'text-[18px] leading-[1.3]',
          )}
        >
          {title}
        </h2>
        {meta ? (
          <div className="text-[12px] text-muted-foreground">{meta}</div>
        ) : null}
      </div>
      {children}
    </DashboardCard>
  )
}

export { DashboardCard, DashboardPanel }
export type { DashboardPanelProps }
