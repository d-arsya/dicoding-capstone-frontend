import { SurfaceCard } from '#/components/ui/card'
import { Switch } from '#/components/ui/switch'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import bookOpenIcon from '../assets/book-open-16b.svg'
import checkLightIcon from '../assets/check-12-light.svg'
import imageIcon from '../assets/image-24.svg'
import infoIcon from '../assets/info-18.svg'
import plusIcon from '../assets/plus-18-dark.svg'
import warningIcon from '../assets/warning-18.svg'
import { pickRules } from './products-fixtures'
import type { OptionGroup } from './products-fixtures'
import type { ProductDraft } from './product-basics-card'

export function MenuPreviewCard({
  draft,
  photoUrl,
}: {
  draft: ProductDraft
  photoUrl: string | null
}) {
  return (
    <SurfaceCard className="gap-4 p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[18px] leading-[1.3] font-semibold">
          Menu preview
        </h2>
        <p className="text-[12px] text-muted-foreground">
          How guests and cashiers will see it.
        </p>
      </div>
      <div className="flex justify-center rounded-[var(--radius-xl)] bg-background p-4">
        <div className="flex w-[244px] max-w-full flex-col gap-2.5 rounded-[var(--radius-2xl)] bg-card p-3 shadow-[0_8px_12px_rgb(34_46_80/0.06)]">
          <div className="flex h-[132px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[var(--radius-xl)] bg-[var(--primary-soft)]">
            {photoUrl ? (
              <img src={photoUrl} alt="" className="size-full object-cover" />
            ) : (
              <>
                <img src={imageIcon} alt="" width={24} height={24} />
                <p className="text-[11px] font-medium whitespace-nowrap text-muted-foreground">
                  No photo yet
                </p>
              </>
            )}
          </div>
          <div className="flex flex-col gap-0.5 px-1">
            <p className="text-[15px] font-bold">
              {draft.name || 'Product name'}
            </p>
            <p className="text-[12px] text-muted-foreground">
              {draft.category}
            </p>
          </div>
          <div className="flex items-center justify-between px-1">
            <p className="text-[15px] font-bold whitespace-nowrap">
              {formatRupiah(draft.price)}
            </p>
            <span className="flex size-8 items-center justify-center rounded-full bg-secondary">
              <img src={plusIcon} alt="" width={18} height={18} />
            </span>
          </div>
        </div>
      </div>
    </SurfaceCard>
  )
}

export function AvailabilityCard({
  draft,
  onMenu,
  onOnMenuChange,
}: {
  draft: ProductDraft
  onMenu: boolean
  onOnMenuChange: (onMenu: boolean) => void
}) {
  return (
    <SurfaceCard className="gap-4 p-6 lg:flex-1">
      <h2 className="text-[18px] leading-[1.3] font-semibold">
        Availability & recipe
      </h2>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-[13px] font-semibold">Show on menu</p>
          <p className="text-[12px] text-muted-foreground">
            Guest QR menu and counter POS
          </p>
        </div>
        <Switch
          aria-label="Show on menu"
          checked={onMenu}
          onCheckedChange={onOnMenuChange}
        />
      </div>
      <div className="border-t border-border" />
      {draft.hasRecipe ? (
        <div className="flex items-start gap-2.5 rounded-[var(--radius-xl)] bg-success-soft p-4">
          <div className="flex flex-col gap-0.5">
            <p className="text-[13px] font-semibold text-success-foreground">
              Recipe set
            </p>
            <p className="text-[12px] leading-[1.45]">
              Stock deducts from the recipe (BOM) each time this product sells.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-[var(--radius-xl)] bg-secondary-soft p-4">
          <div className="flex items-start gap-2.5">
            <img
              src={warningIcon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <p className="text-[13px] font-semibold">No recipe yet</p>
              <p className="text-[12px] leading-[1.45]">
                Stock won’t deduct when this product sells until you set its
                recipe (BOM).
              </p>
            </div>
          </div>
          <button
            type="button"
            className="flex h-9 w-fit items-center gap-1.5 rounded-full border border-border bg-card px-[17px] text-[13px] font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
          >
            <img src={bookOpenIcon} alt="" width={16} height={16} />
            Set Recipe After Saving
          </button>
        </div>
      )}
    </SurfaceCard>
  )
}

function pickCount(rule: OptionGroup['pick']): number {
  if (rule === 'exactly-1') return 1
  if (rule === 'up-to-2') return 2
  if (rule === 'up-to-3') return 3
  return Number.POSITIVE_INFINITY
}

interface GuestPreviewCardProps {
  draft: ProductDraft
  selection: readonly string[]
  onSelectionChange: (selection: string[]) => void
}

export function GuestPreviewCard({
  draft,
  selection,
  onSelectionChange,
}: GuestPreviewCardProps) {
  const extras = draft.options
    .flatMap((group) => group.choices)
    .filter((choice) => selection.includes(choice.id))
    .reduce((sum, choice) => sum + choice.extraPrice, 0)

  function toggle(group: OptionGroup, choiceId: string) {
    const inGroup = group.choices.map((choice) => choice.id)
    const picked = selection.filter((id) => inGroup.includes(id))
    const others = selection.filter((id) => !inGroup.includes(id))
    if (group.pick === 'exactly-1') {
      onSelectionChange([...others, choiceId])
      return
    }
    if (picked.includes(choiceId)) {
      onSelectionChange(selection.filter((id) => id !== choiceId))
    } else if (picked.length < pickCount(group.pick)) {
      onSelectionChange([...selection, choiceId])
    }
  }

  return (
    <SurfaceCard className="gap-4 p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[18px] leading-[1.3] font-semibold">
          Guest preview
        </h2>
        <p className="text-[12px] text-muted-foreground">
          What guests see when they tap the dish.
        </p>
      </div>
      <div className="flex flex-col gap-3.5 rounded-[var(--radius-xl)] border border-border p-[21px]">
        <div className="flex items-baseline justify-between gap-3 whitespace-nowrap">
          <p className="min-w-0 truncate text-[15px] font-bold">
            {draft.name || 'Product name'}
          </p>
          <p className="text-[13px] font-semibold">
            {formatRupiah(draft.price)}
          </p>
        </div>

        {draft.options.map((group) => {
          const rule = pickRules.find((entry) => entry.value === group.pick)
          const single = group.pick === 'exactly-1'
          return (
            <div key={group.id} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <p className="text-[13px] font-semibold">
                  {group.name || 'Untitled group'}
                  {!group.required || !single ? (
                    <span className="font-normal text-muted-foreground">
                      {' '}
                      · {rule?.label.toLowerCase()}
                    </span>
                  ) : null}
                </p>
                {group.required ? (
                  <span className="rounded-full bg-danger-soft px-2 py-[3px] text-[10px] font-bold tracking-[1.5px] text-danger-foreground">
                    REQUIRED
                  </span>
                ) : null}
              </div>
              {single ? (
                <div className="flex flex-wrap gap-2">
                  {group.choices.map((choice) => {
                    const active = selection.includes(choice.id)
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggle(group, choice.id)}
                        className={cn(
                          'h-9 rounded-full px-[15px] text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25',
                          active
                            ? 'bg-primary px-3.5 font-semibold text-primary-foreground'
                            : 'border border-border',
                        )}
                      >
                        {choice.name || 'Choice'}
                      </button>
                    )
                  })}
                </div>
              ) : (
                group.choices.map((choice) => {
                  const active = selection.includes(choice.id)
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggle(group, choice.id)}
                      className="flex items-center gap-2.5 text-left text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-[18px] shrink-0 items-center justify-center rounded-[6px]',
                          active
                            ? 'bg-primary'
                            : 'border-[1.5px] border-[var(--border-strong)]',
                        )}
                      >
                        {active ? (
                          <img
                            src={checkLightIcon}
                            alt=""
                            width={12}
                            height={12}
                          />
                        ) : null}
                      </span>
                      <span
                        className={cn(
                          'whitespace-nowrap',
                          active && 'font-semibold',
                        )}
                      >
                        {choice.name || 'Choice'}
                      </span>
                      {choice.extraPrice > 0 ? (
                        <span className="text-muted-foreground">
                          +{formatRupiah(choice.extraPrice)}
                        </span>
                      ) : null}
                    </button>
                  )
                })
              )}
            </div>
          )
        })}

        <div className="flex h-[42px] items-center rounded-full border border-border px-[17px] text-[13px] text-[var(--text-disabled)]">
          Notes for the kitchen
        </div>
        <div className="flex h-12 items-center justify-center rounded-full bg-primary text-[15px] font-semibold whitespace-nowrap text-primary-foreground">
          Add to Order · {formatRupiah(draft.price + extras)}
        </div>
      </div>
    </SurfaceCard>
  )
}

export function AffectsRecipeNote() {
  return (
    <div className="flex items-start gap-2.5 rounded-[var(--radius-xl)] bg-info-soft px-4 py-3.5">
      <img
        src={infoIcon}
        alt=""
        width={18}
        height={18}
        className="mt-px shrink-0"
      />
      <p className="text-[12px] leading-[1.45] text-info-foreground">
        Choices marked <strong className="font-bold">Affects recipe</strong>{' '}
        change the ingredients used. Set their amounts in Setup Recipe so stock
        deducts correctly.
      </p>
    </div>
  )
}
