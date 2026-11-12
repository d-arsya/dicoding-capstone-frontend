import { useId, useState } from 'react'
import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import alertCircleIcon from '../assets/alert-circle-14.svg'
import minusIcon from '../assets/minus-18.svg'
import plusIcon from '../assets/plus-18-light.svg'
import { nameExists, suggestName } from './table-name'
import { tableAreas } from './tables-fixtures'
import type { TableArea, TableRecord } from './tables-fixtures'

const MIN_SEATS = 1
const MAX_SEATS = 30

interface AddTableDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tables: readonly TableRecord[]
  onAdd: (input: { name: string; area: TableArea; seats: number }) => void
}

export function AddTableDialog({
  open,
  onOpenChange,
  tables,
  onAdd,
}: AddTableDialogProps) {
  const [name, setName] = useState('')
  const [area, setArea] = useState<TableArea>('Indoor')
  const [seats, setSeats] = useState(4)
  const nameId = useId()
  const messageId = useId()
  const areaGroup = useId()

  const trimmed = name.trim()
  const duplicate = trimmed !== '' && nameExists(trimmed, tables)

  function close(next: boolean) {
    if (!next) {
      setName('')
      setArea('Indoor')
      setSeats(4)
    }
    onOpenChange(next)
  }

  function submit() {
    if (trimmed === '' || duplicate) return
    onAdd({ name: trimmed, area, seats })
    close(false)
  }

  return (
    <ActionDialog
      open={open}
      onOpenChange={close}
      title="Add table"
      description="We'll create its QR code when you save."
      footer={
        <>
          <Button variant="outline" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button disabled={trimmed === '' || duplicate} onClick={submit}>
            {duplicate ? 'Choose Another Name' : 'Add Table'}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor={nameId} className="text-[13px] font-semibold">
            Table name
          </label>
          <input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={duplicate || undefined}
            aria-describedby={messageId}
            placeholder="T-09"
            autoComplete="off"
            className={cn(
              'h-11 w-full rounded-full bg-card px-5 text-[15px] font-semibold outline-none placeholder:font-normal placeholder:text-[var(--text-disabled)] focus:border-primary',
              duplicate
                ? 'border-2 border-destructive'
                : 'border border-[var(--border-strong)]',
            )}
          />
          {duplicate ? (
            <p className="flex items-center gap-1.5 text-[12px] text-danger-foreground">
              <img src={alertCircleIcon} alt="" width={14} height={14} />
              {trimmed.toUpperCase()} already exists. Try{' '}
              {suggestName(trimmed, tables)}.
            </p>
          ) : null}
          <p id={messageId} className="text-[11px] text-muted-foreground">
            Shown on the QR card and the cashier’s order panel, e.g. T-09 or
            VIP-03.
          </p>
        </div>

        <fieldset className="flex flex-col">
          <legend className="pb-2 text-[13px] font-semibold">Area</legend>
          <div className="flex gap-1 rounded-full bg-muted p-1">
            {tableAreas.map((option) => {
              const checked = option === area
              return (
                <label
                  key={option}
                  className={cn(
                    'flex h-9 flex-1 cursor-pointer items-center justify-center rounded-full text-[13px] whitespace-nowrap focus-within:ring-3 focus-within:ring-ring/25',
                    checked
                      ? 'bg-primary font-semibold text-primary-foreground'
                      : 'font-medium',
                  )}
                >
                  <input
                    type="radio"
                    name={areaGroup}
                    checked={checked}
                    onChange={() => setArea(option)}
                    className="sr-only"
                  />
                  {option}
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold">Seats</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fewer seats"
              disabled={seats <= MIN_SEATS}
              onClick={() => setSeats((value) => value - 1)}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25 disabled:opacity-40"
            >
              <img src={minusIcon} alt="" width={18} height={18} />
            </button>
            <output
              aria-live="polite"
              className="w-9 text-center text-[18px] font-bold"
            >
              {seats}
            </output>
            <button
              type="button"
              aria-label="More seats"
              disabled={seats >= MAX_SEATS}
              onClick={() => setSeats((value) => value + 1)}
              className="flex size-10 items-center justify-center rounded-full bg-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:opacity-40"
            >
              <img src={plusIcon} alt="" width={18} height={18} />
            </button>
          </div>
        </div>
      </form>
    </ActionDialog>
  )
}
