import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'
import dismissIcon from './assets/dismiss-16.svg'
import toastCheckIcon from './assets/toast-check-20.svg'

interface FloatingToastProps {
  open: boolean
  title: string
  description?: string
  onDismiss: () => void
  /** Closes itself after this many ms. `0` keeps it until dismissed. */
  autoHideMs?: number
  /** Replaces the default green check inside the round badge. */
  icon?: ReactNode
  /** Shown in place of the dismiss button (e.g. an Undo button). */
  action?: ReactNode
  className?: string
}

/** Single toast pinned under the header, centered. */
function FloatingToast({
  open,
  title,
  description,
  onDismiss,
  autoHideMs = 5000,
  icon,
  action,
  className,
}: FloatingToastProps) {
  useEffect(() => {
    if (!open || autoHideMs <= 0) return
    const timer = window.setTimeout(onDismiss, autoHideMs)
    return () => window.clearTimeout(timer)
  }, [open, autoHideMs, onDismiss])

  if (!open) return null

  return (
    <div
      role="status"
      className={cn(
        'fixed top-[76px] left-1/2 z-50 flex w-max max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 rounded-[var(--radius-xl)] bg-card py-3 pr-3 pl-3.5 shadow-[0_10px_15px_rgb(34_46_80/0.15)]',
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft">
        {icon ?? <img src={toastCheckIcon} alt="" width={20} height={20} />}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 pr-2">
        <span className="text-[13px] font-semibold">{title}</span>
        {description ? (
          <span className="text-[12px] text-muted-foreground">
            {description}
          </span>
        ) : null}
      </span>
      {action ?? (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted outline-none hover:bg-[var(--border)] focus-visible:ring-3 focus-visible:ring-ring/25"
        >
          <img src={dismissIcon} alt="" width={16} height={16} />
        </button>
      )}
    </div>
  )
}

export { FloatingToast }
export type { FloatingToastProps }
