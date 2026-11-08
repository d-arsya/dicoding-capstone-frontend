import type { ReactNode } from 'react'
import { CircleAlert, PackageOpen } from 'lucide-react'
import { cn } from '#/lib/utils'

interface FeedbackStateProps {
  title: string
  description: string
  variant?: 'empty' | 'error'
  action?: ReactNode
  className?: string
}

function FeedbackState({
  title,
  description,
  variant = 'empty',
  action,
  className,
}: FeedbackStateProps) {
  const error = variant === 'error'

  return (
    <section
      role={error ? 'alert' : 'status'}
      className={cn(
        'flex min-h-52 flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed p-6 text-center',
        error
          ? 'border-danger bg-danger-soft/40'
          : 'border-border bg-background',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-full',
          error
            ? 'bg-danger-soft text-danger-foreground'
            : 'bg-primary-soft text-primary',
        )}
      >
        {error ? (
          <CircleAlert aria-hidden="true" className="size-6" />
        ) : (
          <PackageOpen aria-hidden="true" className="size-6" />
        )}
      </span>
      <h3 className="mt-4 text-[15px] font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </section>
  )
}

export { FeedbackState }
export type { FeedbackStateProps }
