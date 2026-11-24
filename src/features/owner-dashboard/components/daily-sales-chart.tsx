import { useId, useMemo, useState } from 'react'
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ReportingOverview } from '#/lib/api/reporting'
import { cn } from '#/lib/utils'
import { dateOnly, integer, rupiah } from '../reporting-format'

type DailySalesChartProps = {
  points: ReportingOverview['finance']['dailySales']
  grossMarginRatio?: number | undefined
}

type ChartViewMode = 'revenue_profit' | 'orders' | 'cumulative'

const mutedText = { fontSize: 10, fill: 'var(--muted-foreground)' }

function compactRupiah(value: number) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString('id-ID', {
      maximumFractionDigits: 1,
    })} jt`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toLocaleString('id-ID', {
      maximumFractionDigits: 0,
    })} rb`
  }
  return String(value)
}

export function DailySalesChart({
  points,
  grossMarginRatio = 0.64,
}: DailySalesChartProps) {
  const [mode, setMode] = useState<ChartViewMode>('revenue_profit')
  const gradientId = useId()

  const enrichedPoints = useMemo(() => {
    let runningSales = 0
    let runningProfit = 0
    let runningOrders = 0
    return points.map((point) => {
      const estimatedProfit = Math.round(point.salesBeforeTax * grossMarginRatio)
      runningSales += point.salesBeforeTax
      runningProfit += estimatedProfit
      runningOrders += point.paidOrderCount
      return {
        ...point,
        estimatedProfit,
        cumulativeSales: runningSales,
        cumulativeProfit: runningProfit,
        cumulativeOrders: runningOrders,
      }
    })
  }, [points, grossMarginRatio])

  const stats = useMemo(() => {
    const activeDays = enrichedPoints.filter((p) => p.salesBeforeTax > 0)
    const totalSales = enrichedPoints.reduce(
      (acc, p) => acc + p.salesBeforeTax,
      0,
    )
    const avgDailySales =
      enrichedPoints.length > 0
        ? Math.round(totalSales / enrichedPoints.length)
        : 0
    const peakDay =
      [...enrichedPoints].sort(
        (a, b) => b.salesBeforeTax - a.salesBeforeTax,
      )[0] ?? null
    return {
      activeDayCount: activeDays.length,
      avgDailySales,
      peakDay,
    }
  }, [enrichedPoints])

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-xl bg-muted p-1 text-xs"
          role="group"
          aria-label="Mode visualisasi grafik penjualan"
        >
          {(
            [
              ['revenue_profit', 'Omzet & Laba'],
              ['orders', 'Volume Order'],
              ['cumulative', 'Kumulatif'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={cn(
                'rounded-lg px-2.5 py-1 font-medium transition-colors',
                mode === key
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {mode === 'revenue_profit' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                Omzet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-success" />
                Est. Laba Kotor
              </span>
            </>
          ) : mode === 'orders' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-secondary" />
                Transaksi Paid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                Omzet Harian
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                Omzet Kumulatif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-success" />
                Laba Kumulatif
              </span>
            </>
          )}
        </div>
      </div>

      <div aria-hidden="true" className="overflow-x-auto pb-2">
        <div
          className="h-60 min-w-full"
          style={{ width: `${Math.max(100, enrichedPoints.length * 4.5)}%` }}
        >
          <ComposedChart
            responsive
            accessibilityLayer={false}
            data={enrichedPoints}
            margin={{ top: 16, right: 10, bottom: 0, left: 0 }}
            style={{ width: '100%', height: '100%' }}
          >
            <defs>
              <linearGradient
                id={`${gradientId}-sales`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.32}
                />
                <stop
                  offset="95%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.02}
                />
              </linearGradient>
              <linearGradient
                id={`${gradientId}-profit`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--chart-3)"
                  stopOpacity={0.25}
                />
                <stop
                  offset="95%"
                  stopColor="var(--chart-3)"
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />
            <XAxis
              dataKey="date"
              interval={enrichedPoints.length > 14 ? 1 : 0}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={mutedText}
              tickFormatter={(date: string) =>
                enrichedPoints.length === 1
                  ? dateOnly(date)
                  : `${date.slice(8)}/${date.slice(5, 7)}`
              }
            />
            <YAxis
              yAxisId="left"
              tickLine={false}
              axisLine={false}
              tick={mutedText}
              width={48}
              tickFormatter={(value: number) =>
                mode === 'orders'
                  ? integer.format(value)
                  : compactRupiah(value)
              }
            />
            {mode === 'orders' ? (
              <YAxis
                yAxisId="right"
                orientation="right"
                tickLine={false}
                axisLine={false}
                tick={mutedText}
                width={48}
                tickFormatter={(value: number) => compactRupiah(value)}
              />
            ) : null}
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
              isAnimationActive={false}
              content={({ active, label }) => {
                const point = active
                  ? enrichedPoints.find((item) => item.date === label)
                  : undefined
                return point ? (
                  <div className="min-w-48 space-y-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-[var(--shadow-soft)]">
                    <p className="font-semibold text-foreground">
                      {dateOnly(point.date)}
                    </p>
                    <div className="space-y-1 border-t border-border/70 pt-1.5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {mode === 'cumulative'
                            ? 'Omzet Kumulatif'
                            : 'Omzet Harian'}
                        </span>
                        <span className="font-semibold">
                          {rupiah.format(
                            mode === 'cumulative'
                              ? point.cumulativeSales
                              : point.salesBeforeTax,
                          )}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {mode === 'cumulative'
                            ? 'Est. Laba Kumulatif'
                            : 'Est. Laba Kotor'}
                        </span>
                        <span className="font-semibold text-success-foreground">
                          {rupiah.format(
                            mode === 'cumulative'
                              ? point.cumulativeProfit
                              : point.estimatedProfit,
                          )}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          {mode === 'cumulative'
                            ? 'Total Transaksi'
                            : 'Transaksi Paid'}
                        </span>
                        <span className="font-semibold">
                          {integer.format(
                            mode === 'cumulative'
                              ? point.cumulativeOrders
                              : point.paidOrderCount,
                          )}{' '}
                          order
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null
              }}
            />
            {mode === 'revenue_profit' &&
            enrichedPoints.length > 1 &&
            stats.avgDailySales > 0 ? (
              <ReferenceLine
                yAxisId="left"
                y={stats.avgDailySales}
                stroke="var(--chart-2)"
                strokeDasharray="4 4"
              />
            ) : null}

            {mode === 'revenue_profit' ? (
              enrichedPoints.length === 1 ? (
                <>
                  <Bar
                    yAxisId="left"
                    dataKey="salesBeforeTax"
                    fill="var(--chart-1)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="estimatedProfit"
                    fill="var(--chart-3)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                </>
              ) : (
                <>
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="salesBeforeTax"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    fill={`url(#${gradientId}-sales)`}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="estimatedProfit"
                    stroke="var(--chart-3)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: 'var(--chart-3)' }}
                    isAnimationActive={false}
                  />
                </>
              )
            ) : mode === 'orders' ? (
              <>
                <Bar
                  yAxisId="left"
                  dataKey="paidOrderCount"
                  fill="var(--chart-2)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="salesBeforeTax"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: 'var(--chart-1)' }}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <>
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="cumulativeSales"
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  fill={`url(#${gradientId}-sales)`}
                  isAnimationActive={false}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="cumulativeProfit"
                  stroke="var(--chart-3)"
                  strokeWidth={2}
                  fill={`url(#${gradientId}-profit)`}
                  isAnimationActive={false}
                />
              </>
            )}
          </ComposedChart>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs">
        <div>
          <p className="text-muted-foreground">Rata-rata harian</p>
          <p className="mt-0.5 font-semibold">
            {rupiah.format(stats.avgDailySales)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Puncak penjualan</p>
          <p className="mt-0.5 font-semibold">
            {stats.peakDay && stats.peakDay.salesBeforeTax > 0
              ? `${dateOnly(stats.peakDay.date)} (${rupiah.format(stats.peakDay.salesBeforeTax)})`
              : '–'}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Hari aktif transaksi</p>
          <p className="mt-0.5 font-semibold">
            {integer.format(stats.activeDayCount)} /{' '}
            {integer.format(enrichedPoints.length)} hari
          </p>
        </div>
      </div>

      <table className="sr-only">
        <caption>Grafik penjualan sebelum pajak per hari</caption>
        <thead>
          <tr>
            <th scope="col">Tanggal</th>
            <th scope="col">Transaksi Paid</th>
            <th scope="col">Penjualan sebelum pajak</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <td>{dateOnly(point.date)}</td>
              <td>{integer.format(point.paidOrderCount)}</td>
              <td>{rupiah.format(point.salesBeforeTax)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
