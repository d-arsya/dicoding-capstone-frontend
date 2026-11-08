import type { ComponentProps } from 'react'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '#/lib/utils'

const alertVariants = cva(
  'grid w-full grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-[var(--radius-xl)] border p-4 text-left [&>svg]:mt-0.5 [&>svg]:size-5',
  {
    variants: {
      variant: {
        info: 'border-info/20 bg-info-soft text-info-foreground',
        success: 'border-success/20 bg-success-soft text-success-foreground',
        warning: 'border-warning/20 bg-warning-soft text-warning-foreground',
        danger: 'border-destructive/20 bg-danger-soft text-danger-foreground',
        neutral: 'border-border bg-card text-foreground',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

function Alert({
  className,
  variant,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('text-[13px] font-semibold', className)}
      {...props}
    />
  )
}

function AlertDescription({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('col-start-2 text-[12px] leading-relaxed', className)}
      {...props}
    />
  )
}

export { Alert, AlertDescription, AlertTitle }
