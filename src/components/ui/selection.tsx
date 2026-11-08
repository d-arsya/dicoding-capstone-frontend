import type { ComponentProps, ReactNode } from 'react'
import {
  Banknote,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
} from 'lucide-react'
import { cn } from '#/lib/utils'

interface ChipProps extends ComponentProps<'button'> {
  active?: boolean
}

function Chip({ active = false, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-[31px] items-center justify-center rounded-full border px-4 text-[12px] font-semibold transition-colors',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-foreground hover:bg-muted',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

interface PaymentTileProps extends ComponentProps<'button'> {
  label: string
  icon?: ReactNode
  selected?: boolean
}

function PaymentTile({
  label,
  icon,
  selected = false,
  className,
  ...props
}: PaymentTileProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'flex h-[58px] min-w-20 flex-col items-center justify-center gap-1 rounded-[var(--radius-xl)] border bg-card px-3 text-[12px] font-bold transition-colors',
        selected
          ? 'border-[1.5px] border-secondary bg-secondary-soft'
          : 'border-border hover:bg-muted',
        className,
      )}
      {...props}
    >
      <span className="[&_svg]:size-[18px]">
        {icon ?? <Banknote aria-hidden="true" />}
      </span>
      {label}
    </button>
  )
}

interface MethodRowProps extends ComponentProps<'button'> {
  label: string
  description: string
  selected?: boolean
  icon?: ReactNode
}

function MethodRow({
  label,
  description,
  selected = false,
  icon,
  className,
  ...props
}: MethodRowProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-[var(--radius-lg)] border px-3 text-left transition-colors',
        selected
          ? 'border-[1.5px] border-primary bg-card'
          : 'border-transparent hover:bg-muted',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] [&_svg]:size-4',
          selected
            ? 'bg-primary text-primary-foreground'
            : 'bg-card text-foreground',
        )}
      >
        {icon ?? <CreditCard aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{label}</span>
        <span className="block text-[11px] text-muted-foreground">
          {description}
        </span>
      </span>
      {selected ? (
        <CheckCircle2 aria-hidden="true" className="size-[18px]" />
      ) : null}
    </button>
  )
}

interface OptionChipProps extends ComponentProps<'button'> {
  label: string
  price?: string
  selected?: boolean
}

function OptionChip({
  label,
  price,
  selected = false,
  className,
  ...props
}: OptionChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex h-12 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold',
        selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-foreground',
        className,
      )}
      {...props}
    >
      {label}
      {price ? (
        <span
          className={cn(
            'text-[11px] font-medium',
            selected ? 'text-secondary' : 'text-muted-foreground',
          )}
        >
          {price}
        </span>
      ) : null}
    </button>
  )
}

interface AddOnRowProps extends ComponentProps<'button'> {
  label: string
  price: string
  checked?: boolean
}

interface OptionGroupHeaderProps extends ComponentProps<'div'> {
  title: string
  required?: boolean
  instruction?: string
}

function OptionGroupHeader({
  title,
  required = false,
  instruction,
  className,
  ...props
}: OptionGroupHeaderProps) {
  return (
    <div className={cn('flex items-center gap-2', className)} {...props}>
      <h3 className="text-[15px] font-bold">{title}</h3>
      {required ? (
        <span className="rounded-full bg-danger-soft px-2 py-1 text-[10px] font-bold text-danger-foreground">
          Wajib
        </span>
      ) : null}
      {instruction ? (
        <span className="ml-auto text-[11px] text-muted-foreground">
          {instruction}
        </span>
      ) : null}
    </div>
  )
}

function AddOnRow({
  label,
  price,
  checked = false,
  className,
  ...props
}: AddOnRowProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-[var(--radius-lg)] border px-4 text-left',
        checked
          ? 'border-[1.5px] border-secondary bg-secondary-soft'
          : 'border-border bg-card',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex size-5 items-center justify-center rounded-md border',
          checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-[var(--border-strong)] bg-card',
        )}
      >
        {checked ? <Check aria-hidden="true" className="size-3" /> : null}
      </span>
      <span className="flex-1 text-[13px] font-medium">{label}</span>
      <span
        className={cn(
          'text-[12px] font-semibold',
          checked ? 'text-warning-foreground' : 'text-muted-foreground',
        )}
      >
        {price}
      </span>
    </button>
  )
}

interface DiscountEntryProps extends ComponentProps<'button'> {
  applied?: boolean
  label?: string
}

function DiscountEntry({
  applied = false,
  label = applied ? 'Diskon diterapkan' : 'Tambah diskon atau voucher',
  className,
  ...props
}: DiscountEntryProps) {
  return (
    <button
      type="button"
      className={cn(
        'flex h-11 w-full items-center gap-3 rounded-[var(--radius-lg)] border px-3 text-[13px] font-semibold',
        applied
          ? 'border-success bg-success-soft text-success-foreground'
          : 'border-secondary bg-secondary-soft text-warning-foreground',
        className,
      )}
      {...props}
    >
      {applied ? (
        <CheckCircle2 aria-hidden="true" className="size-[18px]" />
      ) : (
        <CreditCard aria-hidden="true" className="size-[18px]" />
      )}
      <span className="flex-1 text-left">{label}</span>
      <ChevronRight aria-hidden="true" className="size-4" />
    </button>
  )
}

export {
  AddOnRow,
  Chip,
  DiscountEntry,
  MethodRow,
  OptionChip,
  OptionGroupHeader,
  PaymentTile,
}
export type {
  AddOnRowProps,
  ChipProps,
  DiscountEntryProps,
  MethodRowProps,
  OptionChipProps,
  OptionGroupHeaderProps,
  PaymentTileProps,
}
