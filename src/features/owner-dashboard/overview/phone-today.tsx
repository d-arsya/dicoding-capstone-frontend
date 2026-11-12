import { cn } from '#/lib/utils'
import chevronRightIcon from '../assets/chevron-right.svg'
import { HourlyBars } from '../components/bar-charts'
import { DashboardPanel } from '../components/dashboard-card'
import { FinanceDetailLink } from '../components/finance-detail-link'
import { MiniStat } from '../components/dashboard-stats'
import { PeriodSwitch } from '../components/period-switch'
import type { DashboardPeriod } from '../components/period-switch'
import { formatRupiah } from '../format'
import type { TodaySnapshot } from './dashboard-fixtures'
import { findPeakHour } from './today-panels'

interface PhoneTodayProps {
  snapshot: TodaySnapshot
  enabledPeriods: readonly DashboardPeriod[]
  onPeriodChange: (period: DashboardPeriod) => void
}

/**
 * Phone layout for "today" (Figma 5e). The trailing "Finance Detail" button is
 * not in the frame: the phone header has no menu, so this is the way in.
 */
export function PhoneToday({
  snapshot,
  enabledPeriods,
  onPeriodChange,
}: PhoneTodayProps) {
  const { phone } = snapshot
  const peak = findPeakHour(snapshot.hourly)

  return (
    <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
      <PeriodSwitch
        compact
        value="today"
        enabledPeriods={enabledPeriods}
        onValueChange={onPeriodChange}
      />

      <div className="flex flex-col gap-1 rounded-[var(--radius-2xl)] bg-primary px-5 py-[18px] text-primary-foreground">
        <p className="text-[12px] text-primary-foreground/70">
          {phone.heroLabel}
        </p>
        <p className="text-[32px] leading-[1.15] font-bold">
          {phone.heroValue}
        </p>
        <p className="text-[12px] text-primary-foreground/70">
          {phone.heroNote}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {phone.stats.map((stat) => (
          <MiniStat key={stat.id} {...stat} />
        ))}
      </div>

      <DashboardPanel
        compact
        title="By hour"
        meta={
          peak ? <span className="text-[11px]">Peak {peak.hour}:00</span> : null
        }
      >
        <HourlyBars
          variant="phone"
          points={snapshot.hourly}
          ariaLabel={`Net revenue by hour, peak at ${peak?.hour}:00 with ${peak ? formatRupiah(peak.value) : ''}`}
        />
      </DashboardPanel>

      <DashboardPanel
        compact
        title={`Needs attention · ${phone.attention.length}`}
      >
        {phone.attention.map((item) => (
          <button
            key={item.id}
            type="button"
            className="flex items-center gap-2.5 text-left text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2 shrink-0 rounded-full',
                item.tone === 'danger' ? 'bg-destructive' : 'bg-warning',
              )}
            />
            <span className="whitespace-nowrap">{item.text}</span>
            <img
              src={chevronRightIcon}
              alt=""
              width={16}
              height={16}
              className="shrink-0"
            />
          </button>
        ))}
      </DashboardPanel>

      <FinanceDetailLink className="w-full" />
    </div>
  )
}
