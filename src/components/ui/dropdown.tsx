import type { ReactNode } from 'react'
import { Select } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '#/lib/utils'

interface DropdownOption {
  label: string
  value: string
  disabled?: boolean
}

interface DropdownFieldProps {
  id?: string
  ariaLabel?: string
  label?: string
  options: readonly DropdownOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  helperText?: string
  error?: string | undefined
  leadingIcon?: ReactNode
  className?: string
}

function DropdownField({
  id,
  ariaLabel,
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Pilih opsi',
  disabled,
  helperText,
  error,
  leadingIcon,
  className,
}: DropdownFieldProps) {
  return (
    <Select.Root
      id={id}
      items={options}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onValueChange={(nextValue) => {
        if (nextValue !== null) onValueChange?.(nextValue)
      }}
    >
      <div className={cn('flex w-full flex-col gap-1.5', className)}>
        {label ? (
          <Select.Label className="text-[11px] font-semibold text-muted-foreground">
            {label}
          </Select.Label>
        ) : null}
        <Select.Trigger
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          className="flex h-11 w-full items-center gap-2 rounded-full border border-border bg-card px-4 text-left text-[13px] outline-none transition-colors hover:bg-muted data-[disabled]:cursor-not-allowed data-[disabled]:text-[var(--text-disabled)] data-[popup-open]:border-primary aria-invalid:border-[1.5px] aria-invalid:border-destructive"
        >
          {leadingIcon && (
            <span className="shrink-0 text-muted-foreground [&_svg]:size-4">
              {leadingIcon}
            </span>
          )}
          <Select.Value
            className="min-w-0 flex-1 truncate data-placeholder:text-[var(--text-disabled)]"
            placeholder={placeholder}
          />
          <Select.Icon>
            <ChevronDown aria-hidden="true" className="size-4" />
          </Select.Icon>
        </Select.Trigger>
        {error || helperText ? (
          <span
            className={cn(
              'text-[11px]',
              error ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {error || helperText}
          </span>
        ) : null}
      </div>
      <Select.Portal>
        <Select.Positioner
          className="z-[70] outline-none"
          sideOffset={6}
          alignItemWithTrigger={false}
          collisionPadding={12}
        >
          <Select.Popup className="min-w-[var(--anchor-width)] max-w-[min(24rem,var(--available-width))] overflow-hidden rounded-[var(--radius-lg)] border border-border bg-popover p-1 text-popover-foreground shadow-[var(--shadow-elevated)] outline-none transition-[transform,opacity] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <Select.List className="max-h-[min(16rem,calc(var(--available-height)-12px))] overflow-y-auto">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled ?? false}
                  className="grid cursor-default grid-cols-[20px_1fr] items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-[12px] outline-none data-[disabled]:cursor-not-allowed data-[disabled]:text-[var(--text-disabled)] data-[highlighted]:bg-primary data-[highlighted]:text-primary-foreground"
                >
                  <Select.ItemIndicator>
                    <Check aria-hidden="true" className="size-4" />
                  </Select.ItemIndicator>
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}

export { DropdownField }
export type { DropdownFieldProps, DropdownOption }
