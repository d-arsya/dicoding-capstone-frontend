import { useState } from 'react'
import { PageHeader } from '#/components/layout/page-header'
import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { PillTabs } from '#/components/ui/tabs'
import { cn } from '#/lib/utils'
import alertIcon from '../assets/alert-18-red.svg'
import checkIcon from '../assets/bullet-check-18.svg'
import chevronIcon from '../assets/chevron-down-14.svg'
import clipboardIcon from '../assets/post-clipboard-24.svg'
import { useInventoryStore } from '../inventory-store'
import {
  fmtDiff,
  fmtNetRupiah,
  fmtSignedRupiah,
  fmtStock,
  lossReasons,
  pastCounts,
  reasonHelp,
  resultOf,
  totalsOf,
} from './opname-model'
import type { LossReason, OpnameSheet, SheetLine } from './opname-model'
import { useOpnameStore } from './opname-store'
import { sheetCrumbs } from './sheet-crumbs'
import type { Ingredient } from '../inventory-model'

type Show = 'differences' | 'all'

const columns = 'xl:grid-cols-[1.2fr_0.9fr_0.9fr_0.9fr_1fr_1.4fr_1.5fr]'

function ReasonSelect({
  line,
  ingredient,
  sheetId,
  invalid,
}: {
  line: SheetLine
  ingredient: Ingredient
  sheetId: string
  invalid: boolean
}) {
  const setReason = useOpnameStore((state) => state.setReason)
  return (
    <span className="relative block">
      <select
        aria-label={`Reason for ${ingredient.name.toLowerCase()}`}
        aria-invalid={invalid}
        value={line.reason ?? ''}
        onChange={(event) =>
          setReason(
            sheetId,
            line.ingredientId,
            event.target.value === ''
              ? null
              : (event.target.value as LossReason),
          )
        }
        className={cn(
          'h-10 w-full appearance-none rounded-full bg-card pr-9 pl-4 text-[13px] outline-none focus:border-primary',
          invalid
            ? 'border-2 border-destructive text-[var(--text-disabled)]'
            : 'border border-[var(--border-strong)]',
        )}
      >
        <option value="">Choose reason</option>
        {lossReasons.map((reason) => (
          <option key={reason} value={reason}>
            {reason}
          </option>
        ))}
      </select>
      <img
        src={chevronIcon}
        alt=""
        width={14}
        height={14}
        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
      />
    </span>
  )
}

function ReviewRow({
  sheetId,
  line,
  ingredient,
}: {
  sheetId: string
  line: SheetLine
  ingredient: Ingredient
}) {
  const setNote = useOpnameStore((state) => state.setNote)
  const result = resultOf(line, ingredient)
  const unit = ingredient.unit
  const gain = result.kind === 'gain'
  const loss = result.kind === 'loss'
  const missing = loss && line.reason === null
  const diff = result.diff ?? 0

  const reason = gain ? (
    <span className="flex h-10 items-center rounded-full bg-success-soft px-3.5 text-[13px] font-semibold text-success-foreground">
      Count correction
    </span>
  ) : loss ? (
    <ReasonSelect
      line={line}
      ingredient={ingredient}
      sheetId={sheetId}
      invalid={missing}
    />
  ) : (
    <span className="text-[13px] text-muted-foreground">Matches</span>
  )

  const note = (
    <input
      aria-label={`Note for ${ingredient.name.toLowerCase()}`}
      placeholder={
        gain && line.note === ''
          ? 'Resets the flagged balance to zero'
          : 'Optional'
      }
      value={line.note}
      onChange={(event) =>
        setNote(sheetId, line.ingredientId, event.target.value)
      }
      className="h-10 w-full rounded-full border border-[var(--border-strong)] bg-card px-[15px] text-[12px] outline-none placeholder:text-[var(--text-disabled)] focus:border-primary"
    />
  )

  return (
    <div role="row" className="border-b border-border py-2.5 last:border-b-0">
      <div
        className={cn(
          'flex flex-col gap-2 xl:grid xl:items-center xl:gap-x-3',
          columns,
        )}
      >
        <p className="text-[13px] font-semibold">{ingredient.name}</p>
        <p
          className={cn(
            'text-[13px] xl:text-right',
            line.system < 0 && 'text-danger-foreground',
          )}
        >
          <span className="text-muted-foreground xl:hidden">System </span>
          {fmtStock(line.system, unit)} {unit}
        </p>
        <p className="text-[13px] xl:text-right">
          <span className="text-muted-foreground xl:hidden">Counted </span>
          {fmtStock(result.counted ?? 0, unit)} {unit}
        </p>
        <p
          className={cn(
            'text-[13px] font-semibold xl:text-right',
            loss && 'text-danger-foreground',
            gain && 'text-success-foreground',
            result.kind === 'match' && 'font-normal text-muted-foreground',
          )}
        >
          <span className="font-normal text-muted-foreground xl:hidden">
            Difference{' '}
          </span>
          {fmtDiff(diff, unit, true)}
        </p>
        <p
          className={cn(
            'text-[13px] xl:text-right',
            gain && 'text-success-foreground',
          )}
        >
          <span className="text-muted-foreground xl:hidden">Value </span>
          {result.kind === 'match' ? '—' : fmtSignedRupiah(result.value)}
        </p>
        {reason}
        {note}
      </div>
      {missing ? (
        <p role="alert" className="mt-1.5 text-[12px] text-danger-foreground">
          {ingredient.name}: pick a reason for this loss
        </p>
      ) : null}
    </div>
  )
}

function PostDialog({
  sheet,
  open,
  onOpenChange,
  onPost,
}: {
  sheet: OpnameSheet
  open: boolean
  onOpenChange: (open: boolean) => void
  onPost: () => void
}) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const totals = totalsOf(
    sheet.lines,
    new Map(ingredients.map((entry) => [entry.id, entry])),
  )
  const flagged = sheet.lines.find((line) => line.flagged)
  const flaggedName = ingredients.find(
    (entry) => entry.id === flagged?.ingredientId,
  )?.name
  const bullets = [
    'Losses come off the oldest batch first.',
    flaggedName ? `${flaggedName}’s below-zero flag is cleared.` : null,
    'The owner gets it to review, and the dashboard stock panel updates.',
  ].filter((text): text is string => text !== null)

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Post ${sheet.id}?`}
      description="Stock updates right away and this count can’t be edited after posting."
      icon={<img src={clipboardIcon} alt="" width={24} height={24} />}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep Editing
          </Button>
          <Button onClick={onPost}>Post Opname</Button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2.5">
        {[
          ['Counted', String(totals.counted)],
          ['Adjusted', String(totals.withDifference)],
          ['Net value', fmtNetRupiah(totals.net)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex min-w-0 flex-col gap-0.5 rounded-[var(--radius-xl)] bg-background px-4 py-3.5"
          >
            <p className="text-[11px] font-medium text-muted-foreground">
              {label}
            </p>
            <p className="text-[18px] font-bold break-words sm:text-[22px]">
              {value}
            </p>
          </div>
        ))}
      </div>
      <ul className="flex flex-col gap-2.5">
        {bullets.map((text) => (
          <li key={text} className="flex items-start gap-2.5">
            <img
              src={checkIcon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <p className="text-[13px] leading-normal">{text}</p>
          </li>
        ))}
      </ul>
    </ActionDialog>
  )
}

export function ReviewView({ sheet }: { sheet: OpnameSheet }) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const setStatus = useOpnameStore((state) => state.setStatus)
  const post = useOpnameStore((state) => state.post)
  const [show, setShow] = useState<Show>('differences')
  const [dialog, setDialog] = useState(false)

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const totals = totalsOf(sheet.lines, byId)
  const rows = sheet.lines.filter((line) => {
    const kind = resultOf(line, byId.get(line.ingredientId)).kind
    return show === 'all' ? kind !== null : kind === 'loss' || kind === 'gain'
  })
  const lastFull = pastCounts.find((count) => count.scope === 'full')

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={sheetCrumbs(sheet.id)}
        title={sheet.id}
        titleAdornment={
          <>
            <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-warning-soft px-2.5 text-[12px] font-semibold text-warning-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-warning"
              />
              Review differences
            </span>
            <span className="hidden text-[13px] font-normal text-muted-foreground sm:inline">
              {totals.counted} of {sheet.lines.length} counted
            </span>
          </>
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => setStatus(sheet.id, 'counting')}
            >
              Back to Count
            </Button>
            <Button
              disabled={totals.missingReasons > 0}
              onClick={() => setDialog(true)}
            >
              {totals.missingReasons > 0
                ? `Choose ${totals.missingReasons} ${totals.missingReasons === 1 ? 'Reason' : 'Reasons'} to Post`
                : 'Post Opname'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_340px]">
        <SurfaceCard className="gap-2.5 px-4 py-5 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Differences
            </h2>
            <PillTabs
              aria-label="Show"
              value={show}
              onValueChange={(value) => setShow(value as Show)}
              items={[
                {
                  label: `With a difference · ${totals.withDifference}`,
                  value: 'differences',
                },
                { label: `All · ${totals.counted}`, value: 'all' },
              ]}
            />
          </div>

          {totals.missingReasons > 0 ? (
            <div className="flex items-center gap-2.5 rounded-[var(--radius-lg)] bg-danger-soft px-3.5 py-2.5">
              <img
                src={alertIcon}
                alt=""
                width={18}
                height={18}
                className="shrink-0"
              />
              <p className="text-[13px] font-medium text-danger-foreground">
                Every loss needs a reason before you can post.{' '}
                {totals.missingReasons} left.
              </p>
            </div>
          ) : null}

          <div
            role="row"
            className={cn(
              'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
              columns,
            )}
          >
            <div role="columnheader">Ingredient</div>
            <div role="columnheader" className="text-right">
              System
            </div>
            <div role="columnheader" className="text-right">
              Counted
            </div>
            <div role="columnheader" className="text-right">
              Difference
            </div>
            <div role="columnheader" className="text-right">
              Value
            </div>
            <div role="columnheader">Reason</div>
            <div role="columnheader">Note</div>
          </div>
          <div role="table" aria-label="Differences" className="flex flex-col">
            {rows.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted-foreground">
                Everything you counted matches the system.
              </p>
            ) : (
              rows.map((line) => {
                const ingredient = byId.get(line.ingredientId)
                return ingredient ? (
                  <ReviewRow
                    key={line.ingredientId}
                    sheetId={sheet.id}
                    line={line}
                    ingredient={ingredient}
                  />
                ) : null
              })
            )}
          </div>
        </SurfaceCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-2.5 p-6">
            <h2 className="pb-1 text-[18px] leading-[1.3] font-semibold">
              Totals
            </h2>
            <div className="flex justify-between text-[13px]">
              <span className="text-muted-foreground">
                Losses · {totals.losses.items}{' '}
                {totals.losses.items === 1 ? 'item' : 'items'}
              </span>
              <span>{fmtNetRupiah(totals.losses.value)}</span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-muted-foreground">
                Corrections · {totals.corrections.items}{' '}
                {totals.corrections.items === 1 ? 'item' : 'items'}
              </span>
              <span className="text-success-foreground">
                {fmtSignedRupiah(totals.corrections.value)}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-strong)] pt-[11px]">
              <span className="text-[13px] font-semibold">Net</span>
              <span className="text-[22px] font-bold">
                {fmtNetRupiah(totals.net)}
              </span>
            </div>
            {lastFull ? (
              <p className="text-[12px] text-muted-foreground">
                Last full count: −Rp {lastFull.netLoss.toLocaleString('id-ID')}
              </p>
            ) : null}
          </SurfaceCard>
          <SurfaceCard className="gap-2.5 p-6 lg:flex-1">
            <h2 className="text-[18px] leading-[1.3] font-semibold">Reasons</h2>
            {reasonHelp.map((item) => (
              <p key={item.name} className="text-[13px] leading-[1.5]">
                <strong>{item.name}</strong> · {item.text}
              </p>
            ))}
            <p className="text-[12px] text-muted-foreground">
              More found than expected is set to Count correction automatically.
            </p>
          </SurfaceCard>
        </div>
      </div>

      <PostDialog
        sheet={sheet}
        open={dialog}
        onOpenChange={setDialog}
        onPost={() => {
          post(sheet.id)
          setDialog(false)
        }}
      />
    </div>
  )
}
