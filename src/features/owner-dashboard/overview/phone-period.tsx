import { FinanceDetailLink } from '../components/finance-detail-link'
import { MiniStat } from '../components/dashboard-stats'
import { PeriodSwitch } from '../components/period-switch'
import type { DashboardPeriod } from '../components/period-switch'
import type { PeriodSnapshot } from './dashboard-fixtures'
import {
  DailyRevenuePanel,
  LossesPanel,
  ReviewTrendPanel,
  TopItemsPanel,
  UsedVsBoughtPanel,
} from './period-panels'

interface PhonePeriodProps {
  period: DashboardPeriod
  snapshot: PeriodSnapshot
  enabledPeriods: readonly DashboardPeriod[]
  onPeriodChange: (period: DashboardPeriod) => void
}

/**
 * Phone layout for "this week" / "this month". No Figma frame exists: it
 * extends the 5e "today" phone layout (hero figure, 2×2 mini stats, compact
 * panels) with the panels of the desktop week frame.
 */
export function PhonePeriod({
  period,
  snapshot,
  enabledPeriods,
  onPeriodChange,
}: PhonePeriodProps) {
  const [net] = snapshot.stats

  return (
    <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
      <PeriodSwitch
        compact
        value={period}
        enabledPeriods={enabledPeriods}
        onValueChange={onPeriodChange}
      />
      <p className="px-1 text-[12px] text-muted-foreground">
        {snapshot.rangeLabel}
      </p>

      <div className="flex flex-col gap-1 rounded-[var(--radius-2xl)] bg-primary px-5 py-[18px] text-primary-foreground">
        <p className="text-[12px] text-primary-foreground/70">
          {snapshot.phone.heroLabel}
        </p>
        <p className="text-[32px] leading-[1.15] font-bold">{net.value}</p>
        <p className="text-[12px] text-primary-foreground/70">{net.note}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {snapshot.phone.stats.map((stat) => (
          <MiniStat key={stat.id} {...stat} />
        ))}
      </div>

      <DailyRevenuePanel compact snapshot={snapshot} />
      <ReviewTrendPanel compact snapshot={snapshot} />
      <UsedVsBoughtPanel compact usedVsBought={snapshot.usedVsBought} />
      <LossesPanel compact losses={snapshot.losses} />
      <TopItemsPanel compact snapshot={snapshot} />

      <FinanceDetailLink className="w-full" />
    </div>
  )
}
