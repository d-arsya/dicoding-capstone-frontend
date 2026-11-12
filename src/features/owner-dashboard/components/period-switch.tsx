import { PillTabs } from '#/components/ui/tabs'
import type { TabItem } from '#/components/ui/tabs'

export type DashboardPeriod = 'today' | 'week' | 'month'

const fullLabels: Record<DashboardPeriod, string> = {
  today: 'Today',
  week: 'This week',
  month: 'This month',
}

const compactLabels: Record<DashboardPeriod, string> = {
  today: 'Today',
  week: 'Week',
  month: 'Month',
}

const periods: readonly DashboardPeriod[] = ['today', 'week', 'month']

interface PeriodSwitchProps {
  value: DashboardPeriod
  onValueChange: (period: DashboardPeriod) => void
  /** Periods that have data; the rest render disabled. */
  enabledPeriods: readonly DashboardPeriod[]
  /** Phone variant: short labels, tabs share the full width. */
  compact?: boolean
}

function PeriodSwitch({
  value,
  onValueChange,
  enabledPeriods,
  compact = false,
}: PeriodSwitchProps) {
  const labels = compact ? compactLabels : fullLabels
  const items: TabItem[] = periods.map((period) => ({
    value: period,
    label: labels[period],
    disabled: !enabledPeriods.includes(period),
  }))

  return (
    <PillTabs
      aria-label="Date range"
      items={items}
      value={value}
      fullWidth={compact}
      onValueChange={(next) => onValueChange(next as DashboardPeriod)}
    />
  )
}

export { PeriodSwitch }
