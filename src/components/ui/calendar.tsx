import type { ComponentProps } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DayPicker, getDefaultClassNames } from 'react-day-picker'
import { cn } from '#/lib/utils'

export type CalendarProps = ComponentProps<typeof DayPicker>

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3', className)}
      classNames={{
        root: cn('w-fit', defaultClassNames.root),
        months: cn(
          'relative flex flex-col gap-4 sm:flex-row',
          defaultClassNames.months,
        ),
        month: cn('flex flex-col gap-3', defaultClassNames.month),
        month_caption: cn(
          'relative flex items-center justify-center pt-1 font-bold text-[13px] text-foreground',
          defaultClassNames.month_caption,
        ),
        caption_label: cn(
          'text-[13px] font-bold text-foreground',
          defaultClassNames.caption_label,
        ),
        nav: cn(
          'absolute inset-x-0 top-0 flex items-center justify-between',
          defaultClassNames.nav,
        ),
        button_previous: cn(
          'flex size-7 items-center justify-center rounded-full border border-border bg-card p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          'flex size-7 items-center justify-center rounded-full border border-border bg-card p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
          defaultClassNames.button_next,
        ),
        month_grid: cn(
          'w-full border-collapse space-y-1',
          defaultClassNames.month_grid,
        ),
        weekdays: cn('flex', defaultClassNames.weekdays),
        weekday: cn(
          'w-8 text-center text-[11px] font-semibold text-muted-foreground',
          defaultClassNames.weekday,
        ),
        week: cn('mt-2 flex w-full', defaultClassNames.week),
        day: cn(
          'relative p-0 text-center text-[12px] focus-within:relative focus-within:z-20',
          defaultClassNames.day,
        ),
        day_button: cn(
          'flex size-8 items-center justify-center rounded-[var(--radius-md)] p-0 font-medium transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          defaultClassNames.day_button,
        ),
        range_start: cn(
          'rounded-l-[var(--radius-md)] rounded-r-none bg-primary text-primary-foreground',
          defaultClassNames.range_start,
        ),
        range_end: cn(
          'rounded-r-[var(--radius-md)] rounded-l-none bg-primary text-primary-foreground',
          defaultClassNames.range_end,
        ),
        range_middle: cn(
          'rounded-none bg-primary-soft font-medium text-primary',
          defaultClassNames.range_middle,
        ),
        selected: cn(
          'bg-primary font-semibold text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground',
          defaultClassNames.selected,
        ),
        today: cn(
          'bg-muted font-bold text-foreground',
          defaultClassNames.today,
        ),
        outside: cn(
          'text-muted-foreground/40 aria-selected:bg-primary-soft/50',
          defaultClassNames.outside,
        ),
        disabled: cn(
          'pointer-events-none text-muted-foreground/30',
          defaultClassNames.disabled,
        ),
        hidden: cn('invisible', defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) => {
          if (orientation === 'left') {
            return <ChevronLeft className="size-4" />
          }
          return <ChevronRight className="size-4" />
        },
      }}
      {...props}
    />
  )
}
