import type { ComponentProps, ReactNode } from 'react'
import { ChevronDown, CircleAlert, Search } from 'lucide-react'
import { cn } from '#/lib/utils'

type FieldState = 'default' | 'focus' | 'error' | 'success'

interface InputFieldProps extends ComponentProps<'input'> {
  label?: string
  helperText?: string
  error?: string | undefined
  state?: FieldState
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
  prefix?: string
}

const stateClasses: Record<FieldState, string> = {
  default: 'border-border',
  focus: 'border-[1.5px] border-primary',
  error: 'border-[1.5px] border-destructive',
  success: 'border-[1.5px] border-success',
}

function InputField({
  id,
  label,
  helperText,
  error,
  state: stateProp = 'default',
  leadingIcon,
  trailingIcon,
  prefix,
  className,
  'aria-invalid': ariaInvalid,
  ...props
}: InputFieldProps) {
  const state: FieldState = error ? 'error' : stateProp
  const invalid = ariaInvalid === true || state === 'error'
  const displayHelperText = error || helperText
  const resolvedTrailingIcon =
    error && !trailingIcon ? (
      <CircleAlert className="size-4 text-destructive shrink-0" />
    ) : (
      trailingIcon
    )

  return (
    <label htmlFor={id} className="flex w-full flex-col gap-1.5">
      {label ? (
        <span className="text-[11px] font-semibold text-muted-foreground">
          {label}
        </span>
      ) : null}
      <span
        className={cn(
          'flex h-11 items-center gap-2 rounded-full border bg-card px-4 text-[13px] transition-colors focus-within:border-primary',
          stateClasses[state],
          className,
        )}
      >
        {leadingIcon ? (
          <span className="shrink-0 text-muted-foreground [&_svg]:size-4">
            {leadingIcon}
          </span>
        ) : null}
        {prefix ? (
          <span className="font-semibold text-muted-foreground">{prefix}</span>
        ) : null}
        <input
          id={id}
          aria-invalid={invalid || undefined}
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-[var(--text-disabled)]"
          {...props}
        />
        <span className="shrink-0 text-muted-foreground [&_svg]:size-4">
          {resolvedTrailingIcon ??
            (invalid ? <CircleAlert aria-hidden="true" /> : null)}
        </span>
      </span>
      {displayHelperText ? (
        <span
          className={cn(
            'text-[11px]',
            invalid ? 'text-destructive font-medium' : 'text-muted-foreground',
          )}
        >
          {displayHelperText}
        </span>
      ) : null}
    </label>
  )
}

interface SearchInputProps extends Omit<
  InputFieldProps,
  'leadingIcon' | 'type'
> {}

function SearchInput({
  placeholder = 'Cari menu atau pesanan',
  ...props
}: SearchInputProps) {
  return (
    <InputField
      type="search"
      leadingIcon={<Search aria-hidden="true" />}
      placeholder={placeholder}
      {...props}
    />
  )
}

interface SelectFieldProps extends ComponentProps<'select'> {
  label?: string
  helperText?: string
}

function SelectField({
  id,
  label,
  helperText,
  className,
  children,
  ...props
}: SelectFieldProps) {
  return (
    <label htmlFor={id} className="flex w-full flex-col gap-1.5">
      {label ? (
        <span className="text-[11px] font-semibold text-muted-foreground">
          {label}
        </span>
      ) : null}
      <span className="relative flex h-11 items-center rounded-full border border-border bg-card px-4">
        <select
          id={id}
          className={cn(
            'w-full appearance-none bg-transparent pr-7 text-[13px] text-foreground outline-none',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-4 size-4 text-muted-foreground"
        />
      </span>
      {helperText ? (
        <span className="text-[11px] text-muted-foreground">{helperText}</span>
      ) : null}
    </label>
  )
}

interface TextareaFieldProps extends ComponentProps<'textarea'> {
  label?: string
  helperText?: string
  error?: string | undefined
}

function TextareaField({
  id,
  label,
  helperText,
  error,
  className,
  ...props
}: TextareaFieldProps) {
  return (
    <label htmlFor={id} className="flex w-full flex-col gap-1.5">
      {label ? (
        <span className="text-[11px] font-semibold text-muted-foreground">
          {label}
        </span>
      ) : null}
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        className={cn(
          'min-h-24 resize-y rounded-[var(--radius-lg)] border border-border bg-card px-4 py-3 text-[13px] text-foreground outline-none placeholder:text-[var(--text-disabled)] focus:border-primary',
          error && 'border-[1.5px] border-destructive',
          className,
        )}
        {...props}
      />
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
    </label>
  )
}

interface AmountInputProps extends Omit<ComponentProps<'input'>, 'size'> {
  prefix?: string
  suffix?: string
  note?: string
  state?: 'focus' | 'error'
}

function AmountInput({
  prefix = 'Rp',
  suffix,
  note,
  state = 'focus',
  className,
  'aria-label': ariaLabel = 'Nominal',
  ...props
}: AmountInputProps) {
  return (
    <label className="block w-full">
      <span
        className={cn(
          'flex h-[68px] items-center gap-3 rounded-[var(--radius-xl)] border-2 bg-card px-5',
          state === 'error' ? 'border-destructive' : 'border-primary',
          className,
        )}
      >
        <span className="text-[18px] font-semibold text-muted-foreground">
          {prefix}
        </span>
        <input
          inputMode="decimal"
          aria-label={ariaLabel}
          aria-invalid={state === 'error' || undefined}
          className="w-0 min-w-0 flex-1 bg-transparent text-[32px] font-bold outline-none"
          {...props}
        />
        {suffix ? (
          <span className="text-[18px] font-semibold text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </span>
      {note ? (
        <span
          className={cn(
            'mt-1.5 block text-[11px]',
            state === 'error'
              ? 'text-danger-foreground'
              : 'text-muted-foreground',
          )}
        >
          {note}
        </span>
      ) : null}
    </label>
  )
}

export { AmountInput, InputField, SearchInput, SelectField, TextareaField }
export type { AmountInputProps, FieldState, InputFieldProps, SearchInputProps }
