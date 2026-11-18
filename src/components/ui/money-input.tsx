import { formatThousands } from '#/lib/format'
import { cn } from '#/lib/utils'

interface MoneyInputProps {
  value: number
  onChange: (value: number) => void
  id?: string
  'aria-label'?: string
  invalid?: boolean
  disabled?: boolean | undefined
  /** `sm` is the 40px height used inside table rows. */
  size?: 'md' | 'sm'
  /** Text before the amount, e.g. `Rp` or `+ Rp`. */
  prefix?: string
  className?: string
}

/** Digits-only input that shows the amount with thousands dots. */
function MoneyInput({
  value,
  onChange,
  id,
  'aria-label': ariaLabel,
  invalid = false,
  disabled,
  size = 'md',
  prefix = 'Rp',
  className,
}: MoneyInputProps) {
  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-[13px] text-muted-foreground',
          size === 'md' ? 'left-[18px]' : 'left-[15px]',
        )}
      >
        {prefix}
      </span>
      <input
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        value={value === 0 ? '' : formatThousands(value)}
        onChange={(event) =>
          onChange(Number(event.target.value.replace(/\D/g, '')) || 0)
        }
        style={{ paddingLeft: prefix.length * 8 + (size === 'md' ? 30 : 26) }}
        className={cn(
          'w-full rounded-full bg-card pr-4 text-[13px] outline-none focus:border-primary',
          size === 'md' ? 'h-11 font-semibold' : 'h-10',
          invalid
            ? 'border-[1.5px] border-destructive'
            : 'border border-[var(--border-strong)]',
        )}
      />
    </div>
  )
}

export { MoneyInput }
export type { MoneyInputProps }
