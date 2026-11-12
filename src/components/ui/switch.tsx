import { Switch as SwitchPrimitive } from '@base-ui/react/switch'
import { cn } from '#/lib/utils'

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  'aria-label': string
  disabled?: boolean
  className?: string
}

/** 40 × 24 pill toggle: navy when on, grey when off. */
function Switch({
  checked,
  onCheckedChange,
  disabled,
  className,
  ...props
}: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={onCheckedChange}
      className={cn(
        'relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full bg-[var(--border-strong)] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/25 data-[checked]:bg-primary data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-[18px] translate-x-[3px] rounded-full bg-card transition-transform data-[checked]:translate-x-[19px]" />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
export type { SwitchProps }
