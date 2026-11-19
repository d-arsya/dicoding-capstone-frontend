import { MoneyInput } from '#/components/ui/money-input'
import { cn } from '#/lib/utils'

type MoneyFieldProps = {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  error?: string | undefined
  helperText?: string | undefined
  disabled?: boolean | undefined
}

export function MoneyField({
  id,
  label,
  value,
  onChange,
  error,
  helperText,
  disabled,
}: MoneyFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[11px] font-semibold text-muted-foreground"
      >
        {label}
      </label>
      <MoneyInput
        id={id}
        value={value}
        onChange={onChange}
        invalid={!!error}
        disabled={disabled}
      />
      {error || helperText ? (
        <span
          className={cn(
            'text-[11px]',
            error ? 'font-medium text-destructive' : 'text-muted-foreground',
          )}
        >
          {error || helperText}
        </span>
      ) : null}
    </div>
  )
}
