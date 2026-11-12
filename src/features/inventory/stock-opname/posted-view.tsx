import { useState } from 'react'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { formatRupiah } from '#/lib/format'
import { cn } from '#/lib/utils'
import checkIcon from '../assets/bullet-check-18.svg'
import { formatDay } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import {
  fmtDiff,
  fmtSignedRupiah,
  fmtStock,
  lossReasons,
  pastCounts,
  resultOf,
  totalsOf,
} from './opname-model'
import type { OpnameSheet } from './opname-model'
import { useOpnameStore } from './opname-store'
import { sheetCrumbs } from './sheet-crumbs'

const columns = 'xl:grid-cols-[1.2fr_1.3fr_0.9fr_1.2fr_1.5fr_0.9fr]'

export function PostedView({ sheet }: { sheet: OpnameSheet }) {
  const ingredients = useInventoryStore((state) => state.ingredients)
  const discards = useInventoryStore((state) => state.discards)
  const sheets = useOpnameStore((state) => state.sheets)
  const setStatus = useOpnameStore((state) => state.setStatus)
  const [toast, setToast] = useState<string | null>(null)

  const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
  const totals = totalsOf(sheet.lines, byId)
  const reviewed = sheet.status === 'reviewed'
  const matched = totals.counted - totals.withDifference

  const adjusted = sheet.lines
    .map((line) => ({
      line,
      ingredient: byId.get(line.ingredientId),
      result: resultOf(line, byId.get(line.ingredientId)),
    }))
    .filter(
      (item) => item.result.kind === 'loss' || item.result.kind === 'gain',
    )

  const lossTotal = -totals.losses.value
  const byReason = lossReasons.map((reason) => {
    const value = adjusted
      .filter(
        (item) => item.result.kind === 'loss' && item.line.reason === reason,
      )
      .reduce((sum, item) => sum - item.result.value, 0)
    return {
      reason,
      value,
      share: lossTotal === 0 ? 0 : (value / lossTotal) * 100,
    }
  })
  const expiredLogged = discards.reduce((sum, item) => sum + item.loss, 0)
  const flagged = sheet.lines.find((line) => line.flagged)
  const flaggedName = flagged ? byId.get(flagged.ingredientId)?.name : undefined

  const recent = [
    ...sheets
      .filter(
        (entry) => entry.status === 'posted' || entry.status === 'reviewed',
      )
      .map((entry) => ({
        key: entry.id,
        label: `${formatDay(entry.date)} · ${entry.scope === 'full' ? 'full' : `${entry.lines.length} items`}`,
        net: totalsOf(entry.lines, byId).net,
      })),
    ...pastCounts.map((count) => ({
      key: count.id,
      label: `${formatDay(count.date)} · ${count.scope === 'full' ? 'full' : `${count.count} items`}`,
      net: -count.netLoss,
    })),
  ]

  const updated = [
    {
      title: 'Warehouse stock',
      text: `${totals.counted} balances set to the counted amounts`,
    },
    {
      title: flaggedName ? `${flaggedName} flag` : 'Flagged ingredients',
      text: flaggedName
        ? 'Cleared · now counted, and on the shopping list if low'
        : 'None were flagged for this count',
    },
    { title: 'Owner dashboard', text: 'Stock panel and loss total updated' },
  ]

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <PageHeader
        crumbs={sheetCrumbs(sheet.id)}
        title={sheet.id}
        titleAdornment={
          <span
            className={cn(
              'inline-flex h-[26px] items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap',
              reviewed
                ? 'bg-success-soft text-success-foreground'
                : 'bg-warning-soft text-warning-foreground',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                reviewed ? 'bg-success' : 'bg-warning',
              )}
            />
            {reviewed
              ? 'Posted · reviewed'
              : 'Posted · waiting for your review'}
          </span>
        }
        subtitle={`${sheet.lines.length} ingredients counted by ${sheet.countedBy} · posted ${formatDay(sheet.date)}, ${sheet.postedTime ?? ''}`}
        actions={
          reviewed ? null : (
            <>
              <Button
                variant="outline"
                onClick={() => setToast(`Question sent to ${sheet.countedBy}`)}
              >
                Ask {sheet.countedBy.split(' ')[0]} a Question
              </Button>
              <Button
                onClick={() => {
                  setStatus(sheet.id, 'reviewed')
                  setToast('Marked as reviewed')
                }}
              >
                Mark as Reviewed
              </Button>
            </>
          )
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-2 px-4 py-5 md:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                Adjustments
              </h2>
              <p className="text-[12px] text-muted-foreground">
                {totals.withDifference} ingredients didn’t match · {matched}{' '}
                matched exactly
              </p>
            </div>
            <div
              role="row"
              className={cn(
                'hidden gap-x-3 border-b border-border pt-2 pb-[9px] text-[11px] font-medium text-muted-foreground xl:grid',
                columns,
              )}
            >
              <div role="columnheader">Ingredient</div>
              <div role="columnheader" className="text-right">
                System → counted
              </div>
              <div role="columnheader" className="text-right">
                Difference
              </div>
              <div role="columnheader" className="pl-7">
                Reason
              </div>
              <div role="columnheader">Note</div>
              <div role="columnheader" className="text-right">
                Value
              </div>
            </div>
            <div
              role="table"
              aria-label="Adjustments"
              className="flex flex-col"
            >
              {adjusted.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted-foreground">
                  Every ingredient matched, so nothing was adjusted.
                </p>
              ) : (
                adjusted.map(({ line, ingredient, result }) => {
                  if (!ingredient) return null
                  const unit = ingredient.unit
                  const gain = result.kind === 'gain'
                  const move = `${fmtStock(line.system, unit)} → ${fmtStock(result.counted ?? 0, unit)} ${unit}`
                  const diff = fmtDiff(result.diff ?? 0, unit, true)
                  return (
                    <div
                      key={line.ingredientId}
                      role="row"
                      className="border-b border-border py-3.5 last:border-b-0"
                    >
                      <div
                        className={cn(
                          'hidden items-center gap-x-3 text-[13px] xl:grid',
                          columns,
                        )}
                      >
                        <span className="font-semibold">{ingredient.name}</span>
                        <span className="text-right">{move}</span>
                        <span
                          className={cn(
                            'text-right font-semibold',
                            gain
                              ? 'text-success-foreground'
                              : 'text-danger-foreground',
                          )}
                        >
                          {diff}
                        </span>
                        <span className="pl-7">{line.reason}</span>
                        <span className="text-muted-foreground">
                          {line.note === '' ? '—' : line.note}
                        </span>
                        <span
                          className={cn(
                            'text-right',
                            gain && 'text-success-foreground',
                          )}
                        >
                          {fmtSignedRupiah(result.value)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 xl:hidden">
                        <div className="flex items-baseline justify-between gap-3 text-[13px]">
                          <span className="font-semibold">
                            {ingredient.name}
                          </span>
                          <span
                            className={gain ? 'text-success-foreground' : ''}
                          >
                            {fmtSignedRupiah(result.value)}
                          </span>
                        </div>
                        <p className="text-[12px] text-muted-foreground">
                          {move} ·{' '}
                          <span
                            className={cn(
                              'font-semibold',
                              gain
                                ? 'text-success-foreground'
                                : 'text-danger-foreground',
                            )}
                          >
                            {diff}
                          </span>
                        </p>
                        <p className="text-[12px]">
                          {line.reason}
                          {line.note !== '' ? ` · ${line.note}` : ''}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline justify-end gap-3 border-t border-dashed border-[var(--border-strong)] pt-[13px]">
              <span className="text-[13px] font-semibold">Net</span>
              <span className="text-[28px] leading-[1.1] font-bold">
                {totals.net < 0 ? '−' : ''}
                {formatRupiah(Math.abs(totals.net))}
              </span>
            </div>
          </SurfaceCard>

          <SurfaceCard className="gap-3 px-4 py-5 md:px-6 lg:flex-1">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Updated when posted
            </h2>
            <div className="grid gap-3 md:grid-cols-3">
              {updated.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-2.5 rounded-[var(--radius-xl)] bg-background p-3.5"
                >
                  <img
                    src={checkIcon}
                    alt=""
                    width={18}
                    height={18}
                    className="mt-px shrink-0"
                  />
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[13px] font-semibold">{item.title}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </SurfaceCard>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <SurfaceCard className="gap-3 p-6">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Loss by reason
            </h2>
            {byReason.map((item) => (
              <div key={item.reason} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[13px]">
                  <span>{item.reason}</span>
                  <span className="font-semibold">
                    {formatRupiah(item.value)}
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${item.reason} ${Math.round(item.share)} percent of losses`}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--primary-soft)]"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${item.share}%` }}
                  />
                </div>
              </div>
            ))}
            {expiredLogged > 0 ? (
              <p className="text-[12px] text-muted-foreground">
                Expired stock ({formatRupiah(expiredLogged)}) was logged
                separately from the EXP check.
              </p>
            ) : null}
          </SurfaceCard>

          <SurfaceCard className="gap-1 p-6 lg:flex-1">
            <h2 className="pb-1 text-[18px] leading-[1.3] font-semibold">
              Recent counts
            </h2>
            {recent.map((item, index) => (
              <div
                key={item.key}
                className="flex justify-between border-b border-border py-2 text-[13px] last:border-b-0"
              >
                <span className={index === 0 ? 'font-semibold' : ''}>
                  {item.label}
                </span>
                <span>
                  {item.net < 0 ? '−' : item.net > 0 ? '+' : ''}
                  {formatRupiah(Math.abs(item.net))}
                </span>
              </div>
            ))}
          </SurfaceCard>
        </div>
      </div>

      <FloatingToast
        open={toast !== null}
        title={toast ?? ''}
        onDismiss={() => setToast(null)}
      />
    </div>
  )
}
