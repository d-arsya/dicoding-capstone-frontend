import type { ReactNode } from 'react'
import { Check, Trash2, X } from 'lucide-react'
import { cn } from '#/lib/utils'

interface ToastNoticeProps {
  variant?: 'success' | 'danger'
  title: string
  description: string
  onDismiss?: () => void
  icon?: ReactNode
}

function ToastNotice({
  variant = 'success',
  title,
  description,
  onDismiss,
  icon,
}: ToastNoticeProps) {
  const success = variant === 'success'

  return (
    <div
      role="status"
      className="flex w-full max-w-[360px] items-center gap-3 rounded-[var(--radius-xl)] border border-border bg-card p-4 shadow-[var(--shadow-elevated)]"
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full',
          success
            ? 'bg-success-soft text-success'
            : 'bg-danger-soft text-destructive',
        )}
      >
        {icon ??
          (success ? (
            <Check aria-hidden="true" className="size-[18px]" />
          ) : (
            <Trash2 aria-hidden="true" className="size-[18px]" />
          ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{title}</span>
        <span className="block truncate text-[12px] text-muted-foreground">
          {description}
        </span>
      </span>
      {onDismiss ? (
        <button
          type="button"
          aria-label="Tutup notifikasi"
          onClick={onDismiss}
          className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

export { ToastNotice }
export type { ToastNoticeProps }
