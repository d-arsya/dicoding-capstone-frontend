import {
  DailyComparisonBars,
  LegendSwatch,
  ReviewTrendBars,
} from '../components/bar-charts'
import { DashboardPanel } from '../components/dashboard-card'
import {
  KeyValueRow,
  RankedItems,
  StatsGrid,
} from '../components/dashboard-stats'
import { formatRupiah } from '../format'
import type { PeriodSnapshot } from './dashboard-fixtures'

interface CompactProp {
  /** Phone density. */
  compact?: boolean
}

/* Panels shared by the desktop and phone layouts of week / month. */

export function DailyRevenuePanel({
  snapshot,
  compact = false,
}: { snapshot: PeriodSnapshot } & CompactProp) {
  return (
    <DashboardPanel
      compact={compact}
      title="Net revenue by day"
      meta={
        <div className="flex gap-4">
          <LegendSwatch
            label={snapshot.legend.current}
            className="bg-primary"
          />
          <LegendSwatch
            label={snapshot.legend.previous}
            className="bg-[var(--border-strong)]"
          />
        </div>
      }
    >
      <DailyComparisonBars
        variant={compact ? 'phone' : 'desktop'}
        days={snapshot.daily}
        ariaLabel={snapshot.dailyAriaLabel}
      />
    </DashboardPanel>
  )
}

export function ReviewTrendPanel({
  snapshot,
  compact = false,
}: { snapshot: PeriodSnapshot } & CompactProp) {
  return (
    <DashboardPanel
      compact={compact}
      title="Positive reviews"
      meta="Last 4 weeks"
    >
      <ReviewTrendBars
        points={snapshot.reviewTrend}
        ariaLabel={snapshot.reviewTrendAriaLabel}
      />
    </DashboardPanel>
  )
}

export function UsedVsBoughtPanel({
  usedVsBought,
  compact = false,
}: { usedVsBought: PeriodSnapshot['usedVsBought'] } & CompactProp) {
  return (
    <DashboardPanel
      compact={compact}
      title="Used vs bought"
      className="gap-2.5"
    >
      <KeyValueRow
        label="Ingredients used (HPP)"
        value={formatRupiah(usedVsBought.used)}
      />
      <KeyValueRow
        label="Ingredients bought"
        value={formatRupiah(usedVsBought.bought)}
      />
      <p className="text-[12px] leading-[1.45] text-muted-foreground">
        {usedVsBought.summary}
      </p>
    </DashboardPanel>
  )
}

export function LossesPanel({
  losses,
  compact = false,
}: { losses: PeriodSnapshot['losses'] } & CompactProp) {
  return (
    <DashboardPanel compact={compact} title="Losses" className="gap-2.5">
      <KeyValueRow
        plainValue
        label="Expired · discarded"
        value={formatRupiah(losses.expired)}
      />
      <KeyValueRow
        plainValue
        label="Stock Opname · net"
        value={formatRupiah(losses.opname)}
      />
      <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-strong)] pt-[9px] whitespace-nowrap">
        <span className="text-[13px] font-semibold">Total</span>
        <span className="text-[18px] font-bold">
          {formatRupiah(losses.expired + losses.opname)}
        </span>
      </div>
      <p className="text-[12px] text-muted-foreground">{losses.shareLabel}</p>
    </DashboardPanel>
  )
}

export function TopItemsPanel({
  snapshot,
  compact = false,
}: { snapshot: PeriodSnapshot } & CompactProp) {
  return (
    <DashboardPanel
      compact={compact}
      title={snapshot.topItemsTitle}
      className="gap-2.5"
    >
      <RankedItems items={snapshot.topItems} />
    </DashboardPanel>
  )
}

export function PeriodDesktopPanels({
  snapshot,
}: {
  snapshot: PeriodSnapshot
}) {
  return (
    <>
      <StatsGrid stats={snapshot.stats} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_448px]">
        <DailyRevenuePanel snapshot={snapshot} />
        <ReviewTrendPanel snapshot={snapshot} />
      </div>
      <div className="grid gap-4 lg:flex-1 lg:grid-cols-3">
        <UsedVsBoughtPanel usedVsBought={snapshot.usedVsBought} />
        <LossesPanel losses={snapshot.losses} />
        <TopItemsPanel snapshot={snapshot} />
      </div>
    </>
  )
}
