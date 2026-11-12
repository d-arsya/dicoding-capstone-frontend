import { useId } from 'react'
import { SurfaceCard } from '#/components/ui/card'
import { Switch } from '#/components/ui/switch'
import { formatThousands } from '#/lib/format'
import { cn } from '#/lib/utils'
import chevronDownIcon from '../assets/chevron-down-14.svg'
import gripIcon from '../assets/grip-18.svg'
import plusDarkIcon from '../assets/plus-20-dark.svg'
import plusSmallIcon from '../assets/plus-16.svg'
import trashIcon from '../assets/trash-16.svg'
import removeIcon from '../assets/x-16.svg'
import { newId, pickRules } from './products-fixtures'
import type { OptionChoice, OptionGroup, PickRule } from './products-fixtures'

const pillInput =
  'h-9 rounded-full border border-border bg-background px-[17px] text-[13px] outline-none focus:border-primary focus:bg-card'

interface ChoiceRowProps {
  choice: OptionChoice
  onChange: (patch: Partial<OptionChoice>) => void
  onRemove: () => void
}

function ChoiceRow({ choice, onChange, onRemove }: ChoiceRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 pl-7">
      <input
        aria-label="Choice name"
        value={choice.name}
        placeholder="Choice name"
        onChange={(event) => onChange({ name: event.target.value })}
        className={cn(pillInput, 'min-w-32 flex-1')}
      />
      <div className="relative w-[130px] shrink-0">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[17px] -translate-y-1/2 text-[13px]"
        >
          + Rp
        </span>
        <input
          aria-label={`Extra price for ${choice.name || 'choice'}`}
          inputMode="numeric"
          autoComplete="off"
          value={formatThousands(choice.extraPrice)}
          onChange={(event) =>
            onChange({
              extraPrice: Number(event.target.value.replace(/\D/g, '')) || 0,
            })
          }
          className={cn(pillInput, 'w-full pr-3 pl-[56px]')}
        />
      </div>
      <button
        type="button"
        aria-pressed={choice.affectsRecipe}
        onClick={() => onChange({ affectsRecipe: !choice.affectsRecipe })}
        className={cn(
          'flex h-6 w-[118px] shrink-0 items-center justify-center rounded-full text-[11px] whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
          choice.affectsRecipe
            ? 'bg-info-soft font-semibold text-info-foreground'
            : 'border border-dashed border-[var(--border-strong)] text-muted-foreground hover:bg-muted',
        )}
      >
        Affects recipe
      </button>
      <button
        type="button"
        aria-label={`Remove ${choice.name || 'choice'}`}
        onClick={onRemove}
        className="flex size-8 shrink-0 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
      >
        <img src={removeIcon} alt="" width={16} height={16} />
      </button>
    </div>
  )
}

interface GroupCardProps {
  group: OptionGroup
  onChange: (patch: Partial<OptionGroup>) => void
  onDelete: () => void
}

function GroupCard({ group, onChange, onDelete }: GroupCardProps) {
  const pickId = useId()

  function updateChoice(choiceId: string, patch: Partial<OptionChoice>) {
    onChange({
      choices: group.choices.map((choice) =>
        choice.id === choiceId ? { ...choice, ...patch } : choice,
      ),
    })
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-[var(--radius-xl)] border border-border px-[17px] py-[15px]">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 pb-1">
        <img
          src={gripIcon}
          alt=""
          width={18}
          height={18}
          className="shrink-0"
        />
        <input
          aria-label="Group name"
          value={group.name}
          placeholder="Group name"
          onChange={(event) => onChange({ name: event.target.value })}
          className="h-10 min-w-40 flex-1 rounded-full border border-[var(--border-strong)] bg-card px-[17px] text-[15px] font-semibold outline-none focus:border-primary sm:w-[240px] sm:flex-none"
        />
        <label className="flex items-center gap-2 pl-2 text-[13px]">
          <Switch
            aria-label={`${group.name || 'Group'} required`}
            checked={group.required}
            onCheckedChange={(required) => onChange({ required })}
          />
          Required
        </label>
        <label
          htmlFor={pickId}
          className="flex items-center gap-2 text-[13px] whitespace-nowrap"
        >
          Guests pick
          <span className="relative">
            <select
              id={pickId}
              value={group.pick}
              onChange={(event) =>
                onChange({ pick: event.target.value as PickRule })
              }
              className="h-[38px] appearance-none rounded-full border border-[var(--border-strong)] bg-card pr-9 pl-[15px] text-[13px] font-semibold outline-none focus:border-primary"
            >
              {pickRules.map((rule) => (
                <option key={rule.value} value={rule.value}>
                  {rule.label}
                </option>
              ))}
            </select>
            <img
              src={chevronDownIcon}
              alt=""
              width={14}
              height={14}
              className="pointer-events-none absolute top-1/2 right-[13px] -translate-y-1/2"
            />
          </span>
        </label>
        <button
          type="button"
          aria-label={`Delete group ${group.name || ''}`.trim()}
          onClick={onDelete}
          className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
        >
          <img src={trashIcon} alt="" width={16} height={16} />
        </button>
      </div>

      {group.choices.map((choice) => (
        <ChoiceRow
          key={choice.id}
          choice={choice}
          onChange={(patch) => updateChoice(choice.id, patch)}
          onRemove={() =>
            onChange({
              choices: group.choices.filter((entry) => entry.id !== choice.id),
            })
          }
        />
      ))}

      <button
        type="button"
        onClick={() =>
          onChange({
            choices: [
              ...group.choices,
              {
                id: newId('choice'),
                name: '',
                extraPrice: 0,
                affectsRecipe: false,
              },
            ],
          })
        }
        className="mt-0.5 ml-7 flex h-7 w-fit items-center gap-1.5 rounded-full px-1 text-[13px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
      >
        <img src={plusSmallIcon} alt="" width={16} height={16} />
        Add Choice
      </button>
    </div>
  )
}

interface ProductOptionsEditorProps {
  groups: OptionGroup[]
  onChange: (groups: OptionGroup[]) => void
}

export function ProductOptionsEditor({
  groups,
  onChange,
}: ProductOptionsEditorProps) {
  return (
    <SurfaceCard className="gap-3.5 px-5 py-6 md:px-7 lg:flex-1">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[22px] leading-tight font-bold">Options</h2>
        <p className="text-[13px] text-muted-foreground">
          Guests and cashiers pick these when they add the item. Drag to
          reorder.
        </p>
      </div>
      {groups.map((group) => (
        <GroupCard
          key={group.id}
          group={group}
          onChange={(patch) =>
            onChange(
              groups.map((entry) =>
                entry.id === group.id ? { ...entry, ...patch } : entry,
              ),
            )
          }
          onDelete={() =>
            onChange(groups.filter((entry) => entry.id !== group.id))
          }
        />
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...groups,
            {
              id: newId('group'),
              name: '',
              required: false,
              pick: 'exactly-1',
              choices: [
                {
                  id: newId('choice'),
                  name: '',
                  extraPrice: 0,
                  affectsRecipe: false,
                },
              ],
            },
          ])
        }
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-dashed border-[var(--border-strong)] bg-card text-[15px] font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
      >
        <img src={plusDarkIcon} alt="" width={20} height={20} />
        Add Option Group
      </button>
    </SurfaceCard>
  )
}
