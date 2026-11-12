import { FinanceDetailLink } from '../components/finance-detail-link'
import { PeriodSwitch } from '../components/period-switch'
import type { DashboardPeriod } from '../components/period-switch'
import {
  monthSnapshot,
  todaySnapshot,
  weekSnapshot,
} from './dashboard-fixtures'
import { PeriodDesktopPanels } from './period-panels'
import { PhonePeriod } from './phone-period'
import { PhoneToday } from './phone-today'
import { TodayDesktopPanels } from './today-panels'

/** Every period now has data; the finance detail is still "today" only. */
const ENABLED_PERIODS: readonly DashboardPeriod[] = ['today', 'week', 'month']

interface DashboardPageProps {
  period: DashboardPeriod
  forecastOffline: boolean
  onPeriodChange: (period: DashboardPeriod) => void
  onRetryForecast: () => void
}

function LiveStatus({ forecastOffline }: { forecastOffline: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-success-foreground">
        <span aria-hidden="true" className="size-2 rounded-full bg-success" />
        {todaySnapshot.statusLine}
      </p>
      {forecastOffline ? (
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-[var(--text-disabled)]"
          />
          Forecast offline
        </p>
      ) : null}
    </div>
  )
}

export function DashboardPage({
  period,
  forecastOffline,
  onPeriodChange,
  onRetryForecast,
}: DashboardPageProps) {
  const periodSnapshot = period === 'month' ? monthSnapshot : weekSnapshot

  return (
    <>
      <div className="lg:hidden">
        {period === 'today' ? (
          <PhoneToday
            snapshot={todaySnapshot}
            enabledPeriods={ENABLED_PERIODS}
            onPeriodChange={onPeriodChange}
          />
        ) : (
          <PhonePeriod
            period={period}
            snapshot={periodSnapshot}
            enabledPeriods={ENABLED_PERIODS}
            onPeriodChange={onPeriodChange}
          />
        )}
      </div>

      <div className="hidden flex-1 flex-col gap-4 px-5 pt-2 pb-5 lg:flex">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] leading-[1.2] font-bold tracking-[-0.5px]">
              Dashboard
            </h1>
            {period === 'today' ? (
              <LiveStatus forecastOffline={forecastOffline} />
            ) : (
              <p className="text-[12px] text-muted-foreground">
                {periodSnapshot.rangeLabel}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PeriodSwitch
              value={period}
              enabledPeriods={ENABLED_PERIODS}
              onValueChange={onPeriodChange}
            />
            <FinanceDetailLink />
          </div>
        </div>

        {period === 'today' ? (
          <TodayDesktopPanels
            snapshot={todaySnapshot}
            forecastOffline={forecastOffline}
            onRetryForecast={onRetryForecast}
          />
        ) : (
          <PeriodDesktopPanels snapshot={periodSnapshot} />
        )}
      </div>
    </>
  )
}
