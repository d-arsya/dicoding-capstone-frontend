import { useId } from 'react'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { cn } from '#/lib/utils'
import alertCircleIcon from '../assets/alert-circle-14.svg'
import infoIcon from '../assets/info-18.svg'
import percentIcon from '../assets/percent-22.svg'
import radioEmptyIcon from '../assets/radio-empty.svg'
import radioSelectedIcon from '../assets/radio-selected.svg'
import { taxTypeOptions } from './tax-fixtures'
import type { TaxType } from './tax-fixtures'

interface TaxFormCardProps {
  activeLabel: string
  type: TaxType
  onTypeChange: (type: TaxType) => void
  rateText: string
  onRateTextChange: (text: string) => void
  rateInvalid: boolean
  dirty: boolean
  canSave: boolean
  lastChangedLabel: string
  onDiscard: () => void
  onSave: () => void
}

export function TaxFormCard({
  activeLabel,
  type,
  onTypeChange,
  rateText,
  onRateTextChange,
  rateInvalid,
  dirty,
  canSave,
  lastChangedLabel,
  onDiscard,
  onSave,
}: TaxFormCardProps) {
  const groupName = useId()
  const rateId = useId()
  const messageId = useId()

  return (
    <SurfaceCard className="gap-6 p-5 md:p-7">
      <div className="flex flex-wrap items-center gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--primary-soft)]">
          <img src={percentIcon} alt="" width={22} height={22} />
        </span>
        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
          <h2 className="text-[20px] leading-tight font-bold md:text-[22px]">
            Tax rate
          </h2>
          <p className="text-[13px] leading-normal text-muted-foreground">
            Added on top of the subtotal for every new order.
          </p>
        </div>
        <span className="flex h-7 items-center gap-1.5 rounded-full bg-success-soft px-3 text-[12px] font-semibold whitespace-nowrap text-success-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          {activeLabel}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className="flex min-w-0 flex-col">
          <legend className="pb-2.5 text-[13px] font-semibold">Tax type</legend>
          <div className="flex flex-col gap-3">
            {taxTypeOptions.map((option) => {
              const checked = option.value === type
              return (
                <label
                  key={option.value}
                  className={cn(
                    'flex cursor-pointer items-center gap-3.5 rounded-[var(--radius-xl)] focus-within:ring-3 focus-within:ring-ring/25',
                    checked
                      ? 'border-[2.5px] border-secondary bg-secondary-soft px-[20.5px] py-[18.5px]'
                      : 'border border-border bg-card px-5 py-[18px]',
                  )}
                >
                  <input
                    type="radio"
                    name={groupName}
                    value={option.value}
                    checked={checked}
                    onChange={() => onTypeChange(option.value)}
                    className="sr-only"
                  />
                  <img
                    src={checked ? radioSelectedIcon : radioEmptyIcon}
                    alt=""
                    width={20}
                    height={20}
                    className="shrink-0"
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-semibold">
                      {option.value}
                    </span>
                    <span
                      className={cn(
                        'text-[12px] leading-[1.45]',
                        !checked && 'text-muted-foreground',
                      )}
                    >
                      {option.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="flex min-w-0 flex-col">
          <label htmlFor={rateId} className="pb-2.5 text-[13px] font-semibold">
            Rate
          </label>
          <div className="relative">
            <input
              id={rateId}
              inputMode="decimal"
              autoComplete="off"
              value={rateText}
              aria-invalid={rateInvalid || undefined}
              aria-describedby={messageId}
              onChange={(event) =>
                onRateTextChange(
                  event.target.value.replace(',', '.').replace(/[^\d.]/g, ''),
                )
              }
              className={cn(
                'h-[68px] w-full rounded-[var(--radius-xl)] bg-card pr-14 pl-[23px] text-[28px] font-bold outline-none transition-colors focus:border-primary',
                rateInvalid
                  ? 'border-2 border-destructive'
                  : 'border border-[var(--border-strong)]',
              )}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-[22px] -translate-y-1/2 text-[22px] font-bold text-muted-foreground"
            >
              %
            </span>
          </div>
          <p
            id={messageId}
            className={cn(
              'flex items-center gap-1.5 pt-2 text-[12px] leading-[1.45]',
              rateInvalid ? 'text-danger-foreground' : 'text-muted-foreground',
            )}
          >
            {rateInvalid ? (
              <>
                <img src={alertCircleIcon} alt="" width={14} height={14} />
                Enter a rate between 0 and 100.
              </>
            ) : (
              'Between 0 and 100. Up to 2 decimals, e.g. 11.5.'
            )}
          </p>
          <div className="mt-3.5 flex items-start gap-2.5 rounded-[var(--radius-lg)] bg-info-soft px-3.5 py-3">
            <img
              src={infoIcon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <p className="text-[12px] leading-[1.45] text-info-foreground">
              A new rate applies to new orders only. Orders already placed keep
              the rate they were placed with.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-[21px]">
        {dirty ? (
          <span className="flex min-w-40 flex-1 items-center gap-2 text-[12px] font-medium text-warning-foreground">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-warning"
            />
            Unsaved changes
          </span>
        ) : (
          <p className="text-[12px] text-muted-foreground">
            Last changed {lastChangedLabel}
          </p>
        )}
        <Button
          variant="outline"
          disabled={!dirty}
          onClick={onDiscard}
          className="disabled:bg-card"
        >
          Discard
        </Button>
        <Button disabled={!canSave} onClick={onSave}>
          {dirty && !canSave ? 'Enter a Valid Rate' : 'Save Tax Rate'}
        </Button>
      </div>
    </SurfaceCard>
  )
}
