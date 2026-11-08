import type { ComponentProps } from 'react'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '#/lib/utils'

const badgeVariants = cva(
  'inline-flex h-[22px] w-fit shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap',
  {
    variants: {
      variant: {
        success: 'bg-success-soft text-success-foreground',
        warning: 'bg-warning-soft text-warning-foreground',
        danger: 'bg-danger-soft text-danger-foreground',
        info: 'bg-info-soft text-info-foreground',
        neutral: 'bg-muted text-muted-foreground',
        accent:
          'h-[21px] rounded-[var(--radius-sm)] bg-secondary px-2 text-[10px] font-bold text-secondary-foreground',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

interface BadgeProps
  extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  showDot?: boolean
}

const dotClasses = {
  success: 'bg-success-foreground',
  warning: 'bg-warning-foreground',
  danger: 'bg-danger-foreground',
  info: 'bg-info-foreground',
  neutral: 'bg-muted-foreground',
  accent: 'bg-secondary-foreground',
} as const

function Badge({
  className,
  variant = 'neutral',
  showDot = variant !== 'accent',
  children,
  ...props
}: BadgeProps) {
  const resolvedVariant = variant ?? 'neutral'

  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant: resolvedVariant }), className)}
      {...props}
    >
      {showDot ? (
        <span
          aria-hidden="true"
          className={cn('size-1.5 rounded-full', dotClasses[resolvedVariant])}
        />
      ) : null}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
export type { BadgeProps }
