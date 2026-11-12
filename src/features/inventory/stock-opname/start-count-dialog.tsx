import { useState } from 'react'
import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import infoIcon from '../assets/info-18.svg'
import radioOffIcon from '../assets/radio-off-20.svg'
import radioOnIcon from '../assets/radio-on-20.svg'
import { stockOf } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import { SELECTED_LIMIT } from './opname-model'
import { suggestedIngredientIds, useOpnameStore } from './opname-store'
import type { OpnameScope } from './opname-model'

const CHIPS_SHOWN = 6

interface StartCountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onStarted: (id: string) => void
}

function Option({
  selected,
  title,
  hint,
  onSelect,
  children,
}: {
  selected: boolean
  title: string
  hint: string
  onSelect: () => void
  children?: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full flex-col gap-3 rounded-[var(--radius-xl)] px-[18px] py-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
        selected
          ? 'border-[2.5px] border-secondary bg-secondary-soft px-4 py-3.5'
          : 'border border-border hover:bg-muted/40',
      )}
    >
      <span className="flex items-center gap-3.5">
        <img
          src={selected ? radioOnIcon : radioOffIcon}
          alt=""
          width={20}
          height={20}
          className="shrink-0"
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-[15px] font-semibold">{title}</span>
          <span className="text-[12px] text-muted-foreground">{hint}</span>
        </span>
      </span>
      {children}
    </button>
  )
}

/** "Start a count" dialog: whole warehouse or a short list of ingredients. */
export function StartCountDialog({
  open,
  onOpenChange,
  onStarted,
}: StartCountDialogProps) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const batches = useInventoryStore((state) => state.batches)
  const start = useOpnameStore((state) => state.start)
  const [scope, setScope] = useState<OpnameScope>('selected')

  const names = new Map(ingredients.map((entry) => [entry.id, entry]))
  const suggested = open ? suggestedIngredientIds() : []
  const count = scope === 'full' ? ingredients.length : suggested.length
  const minutes = Math.max(10, Math.round(ingredients.length * 0.9))

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Start a count"
      description="We save a snapshot of system stock the moment you start."
      className="max-w-[600px]"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const id = start(scope)
              onOpenChange(false)
              onStarted(id)
            }}
          >
            Start Count · {count} Ingredients
          </Button>
        </>
      }
    >
      <div
        role="radiogroup"
        aria-label="What to count"
        className="flex flex-col gap-2.5"
      >
        <p className="text-[13px] font-semibold">What to count</p>
        <Option
          selected={scope === 'full'}
          title="Whole warehouse"
          hint={`${ingredients.length} ingredients · about ${minutes} minutes`}
          onSelect={() => setScope('full')}
        />
        <Option
          selected={scope === 'selected'}
          title="Selected ingredients"
          hint={`${Math.min(SELECTED_LIMIT, ingredients.length)} selected · flagged and high-value first`}
          onSelect={() => setScope('selected')}
        >
          <span className="flex flex-wrap gap-1.5 pl-[34px]">
            {suggested.slice(0, CHIPS_SHOWN).map((id) => {
              const entry = names.get(id)
              const flagged = entry ? stockOf(entry, batches) < 0 : false
              return (
                <span
                  key={id}
                  className={cn(
                    'flex h-7 items-center rounded-full px-3 text-[12px]',
                    flagged
                      ? 'bg-danger-soft font-semibold text-danger-foreground'
                      : 'bg-card font-medium',
                  )}
                >
                  {entry?.name}
                  {flagged ? ' · flagged' : ''}
                </span>
              )
            })}
            {suggested.length > CHIPS_SHOWN ? (
              <span className="flex h-7 items-center rounded-full bg-card px-3 text-[12px] font-medium">
                +{suggested.length - CHIPS_SHOWN} more
              </span>
            ) : null}
          </span>
        </Option>
      </div>

      <div className="flex items-start gap-2.5 rounded-[var(--radius-lg)] bg-info-soft px-3.5 py-3">
        <img
          src={infoIcon}
          alt=""
          width={18}
          height={18}
          className="mt-px shrink-0"
        />
        <p className="text-[12px] leading-[1.45] text-info-foreground">
          Best done after closing. If orders are paid during the count, their
          deductions are kept separate from your numbers.
        </p>
      </div>
    </ActionDialog>
  )
}
