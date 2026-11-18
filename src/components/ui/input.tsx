import type { ComponentProps, ReactNode } from 'react'
import { CircleAlert, Search } from 'lucide-react'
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

export { InputField, SearchInput, TextareaField }
export type { FieldState, InputFieldProps, SearchInputProps }
