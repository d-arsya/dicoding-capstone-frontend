import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import forecastOfflineIcon from '../assets/forecast-offline.svg'
import { HourlyBars, SentimentSplitBar } from '../components/bar-charts'
import type { HourlyPoint } from '../components/bar-charts'
import { DashboardCard, DashboardPanel } from '../components/dashboard-card'
import {
  KeyValueRow,
  RankedItems,
  StatsGrid,
  TextAction,
} from '../components/dashboard-stats'
import { formatRupiah } from '../format'
import type {
  ForecastSummary,
  Satisfaction,
  StockAlert,
  TodaySnapshot,
} from './dashboard-fixtures'

interface PeakHour {
  hour: string
  value: number
}

export function findPeakHour(points: readonly HourlyPoint[]): PeakHour | null {
  let peak: PeakHour | null = null
  for (const point of points) {
    if (point.value !== null && (peak === null || point.value > peak.value)) {
      peak = { hour: point.hour, value: point.value }
    }
  }
  return peak
}

function HourlyRevenuePanel({ hourly }: { hourly: readonly HourlyPoint[] }) {
  const peak = findPeakHour(hourly)
  const first = hourly[0]?.hour
  const last = hourly[hourly.length - 1]?.hour
  const peakLabel = peak
    ? `${peak.hour}:00 with ${formatRupiah(peak.value)}`
    : undefined

  return (
    <DashboardPanel
      title="Net revenue by hour"
      meta={peak ? `Peak ${peak.hour}:00 · ${formatRupiah(peak.value)}` : null}
    >
      <HourlyBars
        variant="desktop"
        points={hourly}
        ariaLabel={`Net revenue by hour from ${first}:00 to ${last}:00, peak at ${peakLabel}`}
      />
    </DashboardPanel>
  )
}

function SatisfactionPanel({ satisfaction }: { satisfaction: Satisfaction }) {
  const { counts, latestNegative } = satisfaction

  return (
    <DashboardPanel title="Guest satisfaction" meta={satisfaction.periodLabel}>
      <div className="flex items-baseline gap-2.5">
        <p className="text-[40px] leading-[1.1] font-bold whitespace-nowrap">
          {satisfaction.positivePct}%
        </p>
        <p className="text-[13px] whitespace-nowrap text-muted-foreground">
          positive
        </p>
        <p className="ml-auto text-[12px] font-semibold text-success-foreground">
          {satisfaction.deltaLabel}
        </p>
      </div>
      <SentimentSplitBar {...counts} />
      <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] bg-danger-soft px-3.5 py-3">
        <p className="text-[11px] font-semibold text-danger-foreground">
          Latest negative · {latestNegative.table} · {latestNegative.time}
        </p>
        <p className="text-[13px] leading-[1.45]">{latestNegative.quote}</p>
      </div>
    </DashboardPanel>
  )
}

function StockAlertsPanel({ alerts }: { alerts: readonly StockAlert[] }) {
  return (
    <DashboardPanel title="Stock & EXP alerts" className="gap-2.5">
      {alerts.map((alert) => (
        <div key={alert.id} className="flex items-center gap-2.5">
          <Badge
            variant={alert.tone}
            showDot={false}
            className="h-6 text-[12px]"
          >
            {alert.badge}
          </Badge>
          <p className="min-w-0 flex-1 text-[13px]">{alert.text}</p>
        </div>
      ))}
      <TextAction>Open Warehouse</TextAction>
    </DashboardPanel>
  )
}

function ForecastPanel({ forecast }: { forecast: ForecastSummary }) {
  return (
    <DashboardPanel
      title="Forecast & restock"
      meta={<span className="text-[11px]">{forecast.updatedAt}</span>}
      className="gap-2"
    >
      <KeyValueRow label="Tomorrow" value={forecast.tomorrow} />
      <KeyValueRow label="Busiest day ahead" value={forecast.busiestDay} />
      <KeyValueRow label="To buy for 7 days" value={forecast.toBuy} />
      <TextAction>See Restock Suggestions</TextAction>
    </DashboardPanel>
  )
}

function ForecastUnavailablePanel({ onRetry }: { onRetry: () => void }) {
  return (
    <DashboardCard className="gap-2.5 border-[1.5px] border-dashed border-[var(--border-strong)] bg-muted px-[25.5px] py-[21.5px] shadow-none">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-card">
          <img src={forecastOfflineIcon} alt="" width={18} height={18} />
        </span>
        <h2 className="min-w-0 flex-1 text-[18px] leading-[1.3] font-semibold">
          Forecast & restock
        </h2>
      </div>
      <p className="text-[13px] font-semibold">Not available right now</p>
      <p className="text-[12px] leading-[1.45]">
        The forecast is loading or offline. Everything else on this page is live
        and correct.
      </p>
      <Button
        variant="outline"
        size="sm"
        className="h-9 w-fit px-[17px]"
        onClick={onRetry}
      >
        Try Again
      </Button>
    </DashboardCard>
  )
}

interface TodayDesktopPanelsProps {
  snapshot: TodaySnapshot
  forecastOffline: boolean
  onRetryForecast: () => void
}

export function TodayDesktopPanels({
  snapshot,
  forecastOffline,
  onRetryForecast,
}: TodayDesktopPanelsProps) {
  return (
    <>
      <StatsGrid stats={snapshot.stats} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_448px]">
        <HourlyRevenuePanel hourly={snapshot.hourly} />
        <SatisfactionPanel satisfaction={snapshot.satisfaction} />
      </div>
      <div className="grid gap-4 lg:flex-1 lg:grid-cols-3">
        <StockAlertsPanel alerts={snapshot.stockAlerts} />
        <DashboardPanel title="Top items today" className="gap-2.5">
          <RankedItems items={snapshot.topItems} />
        </DashboardPanel>
        {forecastOffline ? (
          <ForecastUnavailablePanel onRetry={onRetryForecast} />
        ) : (
          <ForecastPanel forecast={snapshot.forecast} />
        )}
      </div>
    </>
  )
}
